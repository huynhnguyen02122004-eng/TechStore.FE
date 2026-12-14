# Rà soát source và nghiệm thu

Checkpoint: 2026-12-14. Giữ nguyên nghiệp vụ, giao diện, API/DTO, URL, quyền truy cập và toàn bộ test hiện có. Không commit/push hoặc thay đổi backend.

## Trạng thái

Phần tổ chức source có thể làm độc lập với trình duyệt đã được xử lý qua các vòng ghi trong `clean-code-progress.md`. Đồ thị source hiện có 220 file TypeScript/TSX, tất cả có đường tham chiếu từ entry, không có relative import thiếu. Tài liệu này chốt cách phân chia trách nhiệm và các ngoại lệ có lý do; không tiếp tục chia file chỉ vì số dòng.

**Nghiệm thu toàn bộ vẫn bị chặn.** Chưa có bằng chứng kiểm thử tương tác đầy đủ bằng Admin/Owner, nhân viên kho và khách hàng; chưa thể kết luận “clean hết source” hoặc sẵn sàng deploy theo điều kiện hoàn thành của yêu cầu gốc.

## Kết quả theo phạm vi

| Phạm vi | Quyết định tổ chức / ownership đã rà soát | Kiểm chứng và giới hạn |
|---|---|---|
| Entry, routes, session boundary | Một BrowserRouter ổn định; route declarations tách riêng; giữ nguyên URL và lazy Admin chunks. QueryClient bind lifecycle trước render. | Build; test session/cache; source route hiện có được giữ nguyên. |
| Auth, request, cache | Một nguồn session và một cơ chế refresh/retry; consumer import trực tiếp từ `shared/auth`. HTTP auth nằm trong `authApi`, DTO trong `auth.dto`. | Test refresh đồng thời, 401-only retry, phiên cũ, logout, đổi tài khoản, cache clear. |
| Profile storage | Writer tên/điện thoại chuyển về `updateSavedProfileDetails`. Token/ID/role/version và cách xử lý JSON lỗi/thiếu giữ nguyên. | AST mở rộng helper khớp controller cũ; test cache/session/storage/event. |
| Product Admin | Module mẫu gồm page coordinator, components, hooks query/form/mutation, helper và query keys. | Test validation/ảnh/variant/optimistic cache/account keys; build. Cần tương tác upload và mutation thật để nghiệm thu tích hợp. |
| Category, Brand, Specification | Form/dialog nằm trong thư mục sở hữu `categories`, `brands`, `specifications`; helper thuần riêng. Page giữ request, debounce, selection, pagination và mutation. | Đối chiếu AST controller/JSX; HTML thêm/sửa/loading/error/confirm/inactive variant. |
| Storefront Catalog | Home tách promotions/filters/product-card detail. Product detail tách gallery/lightbox/specifications. Page giữ URL/query, chọn variant, bàn phím/scroll lock và cart/chat actions. | Đối chiếu AST và HTML; các kiểm tra storefront backend thật ở checkpoint trước không thay thế so sánh ảnh chụp. |
| Auth UI | Page giữ đăng nhập/đăng ký, nhớ phiên, returnUrl và thêm variant sau đăng nhập. Form/showcase có component riêng; validator thuần riêng. | Test validation/error; HTML mật khẩu ẩn/hiện, độ mạnh, terms, lỗi và submitting. Không tạo tài khoản thật trong refactor. |
| Cart, Checkout, Result | Cart và shipping quote có account/session/query ownership; checkout view tách theo địa chỉ/phương thức/tổng kết, helper/result normalization riêng. Create-order và initiate-payment vẫn là từng operation. | Test payload/quote/session; AST/HTML; chưa kiểm thử tích hợp thanh toán hoặc đặt đơn bằng tài khoản thật. |
| Orders | Helper/form hooks/dialog/detail panels thuộc feature. Customer và Admin giữ validation/fallback/paid aliases khác nhau. List/detail và các thao tác tiếp tục có refresh guard riêng. | Test transitions/validation/COD; AST/HTML. Giữ lifecycle local và các cảnh báo có giải thích bên dưới. |
| Payments, Shipments, Tracking | Query Payments và dialog riêng; helper quy tắc/format riêng. Shipments page giữ request/form coordination. Tracking giữ public lookup sau login guard như trước. | Test COD/dimensions; AST/HTML. Không xác nhận tiền, hủy hoặc thay trạng thái vận đơn thật. |
| Inventory | Dialog detail/adjust/threshold, Pager và helper theo feature. Chỉ gom page size/error/date khi AST giống hệt; transaction/reservation rules giữ riêng. | AST controller/helper và HTML; chưa thay đổi tồn kho thật. |
| Suppliers, Goods Receipts | Stateful form, SupplierSelect và ReceiptBadge nằm trong components; draft/complete/cancel và cache mutation giữ nguyên owner/session guard. | AST; test receipt validation, duplicate/overflow và terminal states. Không nhập kho thật. |
| Returns | Shared domain public API dùng chung; form và admin inspection dialog có owner rõ. Giữ kiểm tra quantity/condition, stock/refund do backend quyết định. | AST; test availability/transitions. Chưa thực hiện receive/refund thật. |
| Chat | Mỗi phía giữ một owner cho REST/SignalR, epoch/request/revision, reconnect/read/draft/uncertain-send. Tách composer, conversation list, message rendering và helper đúng feature. | Test merge/order/revision; AST toàn controller; HTML composer/list/message. Chưa nghiệm thu hai tài khoản, reconnect và human support thật. |
| Notifications | Icon/list row và guards/merge/time helper riêng. Connection, paging, toast, read/navigation coordination vẫn trong NotificationCenter. | Test payload/revision/read/time; AST/HTML. Không đổi đọc thông báo/hội thoại thành cùng một nghiệp vụ. |
| Dashboard | Widgets/query helper/date utilities đã có trách nhiệm riêng. Query key có account/widget/params, signal truyền tới fetcher. | Date/range tests và build; giữ API shape, quyền và render hiện có. |
| Layout, navigation, shared UI | Admin navigation/role policy tách trong `adminNavigation.ts`; layout giữ auth/logout/router. Shared address fields và AdminDataUI có consumer thật. | Test role precedence/menu restrictions/non-mutation; AST layout/helper. `AccountSidebar` giữ fallback đọc hồ sơ hiển thị cũ; request/auth không lấy nguồn session từ fallback này. |
| API, DTO, utils | Endpoint modules chỉ làm HTTP/normalization theo domain; DTO dùng contract hiện có; một Axios client. Giữ các endpoint type exports còn consumer, loại bỏ auth/inventory compatibility exports đã di chuyển hoặc không còn consumer. | Build/typecheck, import graph và đối chiếu body các endpoint bị sửa. Không đổi URL/method/header/param/payload trong vòng này. |
| CSS, public media, config | Giữ CSS/cascade, Tailwind CDN/font và cấu hình proxy hiện tại. Không thêm dependency hoặc đổi bundler/runtime. Public media có thể đến từ backend nên không suy luận unused chỉ từ import graph. | Build/lint. Production API/SignalR/SPA fallback và dependency ngoài trình duyệt vẫn cần kiểm tra ở bước deploy. |
| Dead source/assets | Các alias/file chết được ghi ở từng checkpoint. Vòng cuối loại bỏ `src/assets/hero.png`, `react.svg`, `vite.svg`: không có import, literal reference hoặc dynamic asset loader/config copy; không thuộc production graph. | Có bản sao local ignored; build vẫn qua. Không xóa public media hoặc preview thiết kế chưa đủ bằng chứng. |

## Vì sao một số page vẫn giữ server state local

Product là mẫu phân chia trách nhiệm, không phải yêu cầu chuyển mọi request sang React Query. Các màn hình legacy Orders/Shipments/Inventory và một phần Checkout giữ state local để bảo toàn loading độc lập, reset khi đổi lựa chọn, pagination/debounce, cập nhật tạm thời sau mutation và thứ tự thông báo/reload. Mỗi HTTP operation đã dùng refresh guard riêng; session boundary bỏ state tài khoản cũ. Chuyển toàn bộ sang query trước khi có baseline tương tác sẽ đổi các chính sách này và vượt khỏi mục tiêu giữ nguyên hành vi.

Chat/Notifications giữ controller dài vì refs, event subscriptions, request IDs, account epochs và scroll/read/send sequencing thuộc cùng lifecycle. Giao diện và helper đã tách; không chuyển nguyên khối sang một hook lớn để chỉ làm page ngắn đi. Đây là quyết định giữ ownership, không phải xác nhận các luồng realtime đã được kiểm thử tích hợp.

## Chín cảnh báo effect còn giữ có chủ đích

Không tắt rule hoặc thêm suppression. Đây là các điểm cần baseline tương tác nếu tối ưu state trong một công việc tiếp theo:

| Vị trí | Số cảnh báo | Hành vi hiện có cần giữ |
|---|---:|---|
| InventoryManagementPage, list effect | 1 | Chuyển loading ngay khi query/filter/page/reload thay đổi; giữ nguyên success/error/empty sequence. |
| InventoryManagementPage, detail effect | 1 | Xóa detail/error cũ và bật loading khi đổi variant; cleanup bỏ response cũ. |
| InventoryTransactionPage | 1 | Bật loading và bỏ error khi đổi tab/filter/page; hai bộ dữ liệu/phân trang độc lập. |
| VariantSpecificationManagementPage | 1 | Tự chọn variant đầu tiên khi chưa có lựa chọn sau khi tải danh sách; giữ quan hệ selection/form/query. |
| ShipmentManagementPage | 1 | Sau khi orders tải xong, dùng `orderId` trên URL để chọn đơn/mở form rồi xóa param bằng replace. |
| OrderManagementPage, route detail | 1 | Reset payment/shipment state và mở placeholder detail từ route `:id`, trước khi detail hook tải dữ liệu. |
| OrderManagementPage, filter | 1 | Search/status đổi thì reset pagination về trang 1. |
| useAdminOrderDetail, detail | 1 | Reset error/loading khi detail ID đổi; giữ merge paymentMethod và cleanup active guard. |
| useAdminOrderDetail, shipments | 1 | Reset shipment loading/error riêng và xóa list khi request lỗi; không gộp với trạng thái detail/payment. |

## Kiểm tra cuối

- Build và TypeScript application: đạt.
- Test: 56/56 đạt; toàn bộ test cũ giữ nguyên, bổ sung test role policy và profile storage/session/cache.
- TypeScript no-emit riêng cho tất cả test: đạt.
- Lint: không có error; chín warning ở trên giữ nguyên, không có warning mới.
- Vòng cuối: 14 component JSX tree cùng toàn bộ controller/render được đối chiếu AST; 55 trường hợp HTML trước/sau khớp. Helper Chat, navigation/role, profile storage và endpoint/import migration được kiểm tra riêng.
- Static graph: 220/220 code files reachable, không có missing relative import hoặc unreachable code file. Type imports cũng được tính; đây không phải chứng minh mọi export/public asset đều được dùng.
- Main-chunk size warning còn như loại cảnh báo đã có ở baseline. Không khẳng định cải thiện hiệu năng từ việc tách file.

## Điều kiện còn thiếu để đóng toàn bộ yêu cầu

Người dùng đã đăng nhập Admin và đã đồng ý cấp quyền Chrome. Lần thử mới không còn bị từ chối quyền, nhưng `getApp` báo cửa sổ Chrome đang minimized và yêu cầu `activate_window`; API CUA được cung cấp không có thao tác đó. Đã thử mở Chrome bằng `launch_app`, mở hồ sơ hiện có và xác minh lại; cửa sổ chính vẫn báo minimized. Không đọc token/cookie qua filesystem/CLI hoặc dùng công cụ khác để vượt giới hạn CUA.

Cần cửa sổ Chrome ở trạng thái công cụ đọc được để hoàn tất kiểm tra read-only và dialog/loading/error với phiên Admin. Các luồng mutation/thanh toán/stock/returns/realtime theo vai trò vẫn cần môi trường, dữ liệu và phiên kiểm thử thích hợp. Khi các điều kiện này có sẵn, tiếp tục nghiệm thu theo checkpoint; không khởi động lại các vòng tổ chức source đã được đối chiếu, và không tự xóa các test.
