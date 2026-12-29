# Phố đêm zombie

Game bắn súng góc nhìn thứ nhất, chạy trên trình duyệt máy tính. Bạn chống lại từng đợt zombie trong đêm mưa, trên hai bản đồ: ngã tư **Phố đêm** và **Bến cảng** đầy container. Cứ năm đợt có trùm. Sau mỗi đợt, trận đấu dừng lại để bạn chọn một trong ba nâng cấp.

![Trùm cuối](docs/trum_cuoi.png)

**Chơi ngay:** https://nguyendesign98-lang.github.io/pho-dem-zombie/ (cần máy tính có chuột và bàn phím)

## Chơi thử trên máy

Cần có [Node.js](https://nodejs.org) và mạng (game tải thư viện three.js từ internet). Bấm đúp `index.html` sẽ không chạy.

```bash
npm start
```

Rồi mở địa chỉ hiện ra trong trình duyệt.

| Phím | Tác dụng |
|---|---|
| W A S D | Di chuyển, giữ Shift để chạy, Space để nhảy |
| Chuột | Trái để bắn, giữ phải để ngắm |
| R | Thay đạn |
| 1 2 3 | Đổi súng, chọn thẻ nâng cấp |
| F | Đèn pin |
| Esc hoặc P | Tạm dừng |

## Trong kho có gì

| Thư mục | Nội dung |
|---|---|
| `game/` | Toàn bộ game. Muốn đưa lên web chỉ cần thư mục này |
| `src/` | Model gốc tạo bằng Tripo (GLB) |
| `sfx/` | Âm thanh gốc tạo bằng ElevenLabs |
| `tools/` | Công cụ đưa model và âm thanh vào game |
| `tests/` | Kiểm tra tự động: bot chơi thử, vùng trúng đạn, trùm, độ khó, âm thanh |

## Mã nguồn chính (`game/js/`)

- `main.js`: người chơi, bắn súng, các đợt, độ khó, vòng lặp game
- `upgrades.js`: danh sách nâng cấp giữa các đợt
- `zombie.js`, `boss.js`: zombie và trùm
- `world.js`, `houses.js`: khu phố, và các phần dùng chung cho mọi bản đồ (`kit`)
- `port.js`: bến cảng
- `guns.js`, `fx.js`, `audio.js`: súng, hiệu ứng, âm thanh
- `*_data.js`, `models/`: dữ liệu do `tools/` tạo ra, không sửa tay

## Làm thêm

```bash
npm install
npm test                                        # bot chơi thử (cần Playwright)
node tools/convert.mjs src/boss.glb boss        # đưa model có xương vào game
python3 tools/sfx_make.py                       # tạo tiếng còn thiếu, tốn credit ElevenLabs
python3 tools/sfx_pack.py                       # đóng gói âm thanh vào game
```

`sfx_make.py` không chứa khóa API: nó cần chạy ở nơi đã cấu hình khóa ElevenLabs. Không lưu khóa vào kho này.

`bash tools/deploy.sh` đưa bản mới trong `game/` lên trang chơi công khai (nhánh `gh-pages`).
