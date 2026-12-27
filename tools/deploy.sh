# Đưa game lên trang chơi công khai: nhánh gh-pages chỉ chứa thư mục game/. Chạy sau khi đã commit: bash tools/deploy.sh
set -e; cd "$(dirname "$0")/.."; git push origin "$(git subtree split -q --prefix game HEAD):refs/heads/gh-pages"
