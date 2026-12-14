# TechStore.FE

Frontend React + TypeScript + Vite cho TechStore, gồm storefront và trang quản trị.

## Chạy local

Yêu cầu Node.js 24+ và backend TechStore đang chạy. Cài dependency theo lockfile bằng `npm ci`, sau đó chạy `npm run dev`.

Backend mặc định: `http://localhost:5091`; Swagger: `http://localhost:5091/swagger/index.html`. Vite proxy `/api/v1`, `/hubs/chat` và `/hubs/notifications` đến backend này. `VITE_API_BASE_URL` cho phép đổi API base; không đặt credential hoặc secret vào biến môi trường frontend.

## Kiểm tra

- `npm run build`: typecheck và production bundle.
- `npm run lint`: Oxlint cho `src`, `tests` và `vite.config.ts`; các warning có sẵn được theo dõi trong tài liệu tiến độ.
- `npm test`: Node test runner, gồm auth/session/cache, đơn hàng, phí giao hàng, realtime merge và các quy tắc sản phẩm/nhập kho/trả hàng.
- `npm run preview`: xem bản build local, không thay thế cấu hình API/proxy của môi trường triển khai.

## Tài liệu

- [Kiến trúc source](src/README.md)
- [Tiến độ clean code và phần còn vướng](docs/clean-code-progress.md)
- [Kết quả rà soát và giới hạn nghiệm thu](docs/source-review.md)

Production cần cấu hình API/SignalR, HTTPS/CORS/cookie và SPA fallback tại hosting. Vite dev proxy không được đóng gói trong bản production.
