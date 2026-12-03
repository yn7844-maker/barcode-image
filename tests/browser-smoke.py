"""Run with Python Playwright, Pillow and Chromium against a running app."""
import io
import os
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import expect, sync_playwright

host = os.getenv("APP_URL", "http://localhost:3000")
decoder = Path(__file__).with_name("decode-barcode.cjs")


def assert_barcode(page, label, expected):
    bitmap = page.get_by_role("img", name=label).screenshot()
    assert_barcode_png(bitmap, expected)


def assert_barcode_png(bitmap, expected):
    with Image.open(io.BytesIO(bitmap)) as image:
        grayscale = image.convert("L")
        result = subprocess.check_output(
            ["node", str(decoder), str(image.width), str(image.height)],
            input=grayscale.tobytes(),
        )
    assert result.decode().strip() == expected


def make_card():
    image = Image.new("RGB", (840, 400), "white")
    font = ImageFont.truetype("DejaVuSans.ttf", 53)
    ImageDraw.Draw(image).multiline_text(
        (48, 35), "Product name: Test Milk\nCode: 001234\nPrice: 2300\n2+1",
        fill="black", font=font, spacing=20,
    )
    data = io.BytesIO()
    image.save(data, format="PNG")
    return data.getvalue()


def make_noisy_card():
    image = Image.new("RGB", (840, 400), "white")
    font = ImageFont.truetype("DejaVuSans.ttf", 55)
    draw = ImageDraw.Draw(image)
    draw.text((70, 15), "WEEKEND SALE  2+1", fill="black", font=font)
    draw.text((450, 125), "001234", fill="black", font=font)
    draw.text((70, 255), "Price  987654", fill="black", font=font)
    data = io.BytesIO()
    image.save(data, format="PNG")
    return data.getvalue()


with sync_playwright() as playwright:
    browser_path = os.getenv("CHROMIUM_PATH")
    browser = playwright.chromium.launch(executable_path=browser_path)
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(host)
    page.get_by_role("link", name="상품번호 직접 입력").click()
    page.get_by_label("상품번호 필수").fill("001234")
    page.get_by_label("상품명").fill("테스트 우유")
    page.get_by_role("button", name="바코드 생성").click()
    assert_barcode(page, "Code 128 바코드 001234", "001234")
    page.get_by_role("button", name="목록에 저장").click()
    expect(page.get_by_role("status")).to_have_text("기기 목록에 저장했어요.")
    page.get_by_role("button", name="목록에 저장").click()
    expect(page.get_by_role("status")).to_have_text("목록의 바코드를 업데이트했어요.")
    page.get_by_role("link", name="홈으로").click()
    page.get_by_role("link", name="상품번호 직접 입력").click()
    page.get_by_label("상품번호 필수").fill("4006381333931")
    page.get_by_role("button", name="바코드 생성").click()
    page.get_by_label("바코드 규격").select_option("EAN13")
    assert_barcode(page, "EAN-13 바코드 4006381333931", "4006381333931")
    page.get_by_role("button", name="목록에 저장").click()
    page.get_by_role("link", name="목록 보기").click()
    expect(page).to_have_url(host + "/history")
    page.reload()
    expect(page.locator("li.history-item")).to_have_count(2)
    page.get_by_role("button", name="연속 스캔").click()
    expect(page.get_by_role("dialog")).to_be_visible()
    page.get_by_role("button", name="다음").click()
    expect(page.get_by_role("img", name="Code 128 바코드 001234")).to_be_visible()
    page.get_by_role("button", name="닫기").click()
    page.get_by_label("목록 검색").fill("001234")
    expect(page.locator("li.history-item")).to_have_count(1)
    page.get_by_role("button", name="수정", exact=True).click()
    expect(page.get_by_label("상품번호 필수")).to_have_value("001234")
    page.get_by_label("상품번호 필수").fill("001235")
    page.get_by_role("button", name="바코드 생성").click()
    page.get_by_role("button", name="목록에 저장").click()
    expect(page.get_by_role("status")).to_have_text("목록의 바코드를 업데이트했어요.")
    page.get_by_role("link", name="목록 보기").click()
    expect(page).to_have_url(host + "/history")
    expect(page.locator("li.history-item")).to_have_count(2)
    expect(page.get_by_text("001235 · Code 128")).to_be_visible()
    page.get_by_label("목록 검색").fill("001235")
    page.get_by_role("button", name="삭제", exact=True).click()
    expect(page.locator("li.history-item")).to_have_count(0)
    print("PASS: Code 128 and EAN-13 raster decoded independently by ZXing; save, deduplication, edit, reload, search, delete and sequential scan", flush=True)

    if not os.getenv("SKIP_OCR"):
        page.get_by_role("link", name="홈으로").click()
        page.get_by_role("link", name="사진첩에서 선택").click()
        page.get_by_label("사진첩 열기").set_input_files(
            {"name": "card.png", "mimeType": "image/png", "buffer": make_card()},
        )
        expect(page.get_by_alt_text("선택한 행사카드 사진")).to_be_visible()
        page.get_by_role("radio", name="카드 전체").check()
        page.get_by_role("button", name="사진에서 글자 읽기").click()
        expect(page.get_by_text("인식한 상품번호: 001234")).to_be_visible(timeout=120_000)
        page.get_by_role("button", name="번호 확인 후 바코드 만들기").click()
        expect(page.get_by_label("상품번호 필수")).to_have_value("001234")
        expect(page.get_by_label("상품명")).to_have_value("Test Milk")
        expect(page.get_by_label("가격")).to_have_value("2300")
        expect(page.get_by_label("행사 유형")).to_have_value("2+1")
        print("PASS: synthetic card OCR populates confirmed product fields", flush=True)
        page.get_by_role("link", name="홈으로").click()
        page.get_by_role("link", name="사진첩에서 선택").click()
        page.get_by_label("사진첩 열기").set_input_files(
            {"name": "noisy-card.png", "mimeType": "image/png", "buffer": make_noisy_card()},
        )
        expect(page.get_by_role("radio", name="상품번호만")).to_be_checked()
        photo = page.get_by_alt_text("선택한 행사카드 사진")
        photo.scroll_into_view_if_needed()
        box = photo.bounding_box()
        assert box
        page.mouse.move(box["x"] + box["width"] * .51, box["y"] + box["height"] * .30)
        page.mouse.down()
        page.mouse.move(box["x"] + box["width"] * .83, box["y"] + box["height"] * .51, steps=8)
        page.mouse.up()
        page.get_by_role("button", name="선택한 번호 읽기").click()
        expect(page.get_by_text("인식한 상품번호: 001234")).to_be_visible(timeout=120_000)
        page.get_by_role("button", name="번호 확인 후 바코드 만들기").click()
        expect(page.get_by_label("상품번호 필수")).to_have_value("001234")
        expect(page.get_by_label("가격")).to_have_value("")
        print("PASS: dragged region preserves 001234 and excludes the unrelated six-digit price", flush=True)
        page.goto(host + "/capture?mode=library")
        page.get_by_label("사진첩 열기").set_input_files(
            {"name": "two-numbers.png", "mimeType": "image/png", "buffer": make_noisy_card()},
        )
        photo = page.get_by_alt_text("선택한 행사카드 사진")
        photo.scroll_into_view_if_needed()
        box = photo.bounding_box()
        assert box
        page.mouse.move(box["x"] + box["width"] * .04, box["y"] + box["height"] * .26)
        page.mouse.down()
        page.mouse.move(box["x"] + box["width"] * .93, box["y"] + box["height"] * .84, steps=8)
        page.mouse.up()
        page.get_by_role("button", name="선택한 번호 읽기").click()
        expect(page.get_by_text("읽힌 번호가 여러 개예요.", exact=False)).to_be_visible(timeout=120_000)
        expect(page.get_by_role("button", name="987654", exact=True)).to_be_visible()
        page.get_by_role("button", name="001234", exact=True).click()
        expect(page.get_by_label("상품번호 필수")).to_have_value("001234")
        print("PASS: a wider drag recovers two rows and waits for the user to choose a number", flush=True)
        page.goto(host + "/capture?mode=library")
        digits = Image.new("RGB", (840, 400), "white")
        font = ImageFont.truetype("DejaVuSans.ttf", 48)
        ImageDraw.Draw(digits).text((100, 167), "8   801166   020923", fill="black", font=font)
        photo_data = io.BytesIO()
        digits.rotate(90, expand=True).save(photo_data, format="PNG")
        page.get_by_label("사진첩 열기").set_input_files(
            {"name": "sideways-digits.png", "mimeType": "image/png", "buffer": photo_data.getvalue()},
        )
        photo = page.get_by_alt_text("선택한 행사카드 사진")
        photo.scroll_into_view_if_needed()
        box = photo.bounding_box()
        assert box
        page.mouse.move(box["x"] + box["width"] * .36, box["y"] + box["height"] * .18)
        page.mouse.down()
        page.mouse.move(box["x"] + box["width"] * .64, box["y"] + box["height"] * .93, steps=8)
        page.mouse.up()
        page.get_by_role("button", name="선택한 번호 읽기").click()
        expect(page.get_by_text("인식한 상품번호: 8801166020923")).to_be_visible(timeout=120_000)
        page.get_by_role("button", name="번호 확인 후 바코드 만들기").click()
        expect(page.get_by_label("상품번호 필수")).to_have_value("8801166020923")
        page.get_by_role("button", name="바코드 생성").click()
        page.get_by_label("바코드 규격").select_option("EAN13")
        with page.expect_download() as download:
            page.get_by_role("button", name="PNG 이미지 저장").click()
        png = download.value
        assert png.suggested_filename == "barcode-8801166020923-ean13.png"
        assert_barcode_png(Path(png.path()).read_bytes(), "8801166020923")
        print("PASS: sideways grouped digits produced a downloadable EAN-13 PNG without barcode bars in the input photo", flush=True)
    assert not errors, errors
