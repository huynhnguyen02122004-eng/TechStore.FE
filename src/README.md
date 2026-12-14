# Cấu trúc `src`

Ứng dụng dùng feature-based architecture: màn hình và mã nghiệp vụ được nhóm theo phân hệ, còn các phần hạ tầng/giao diện thực sự dùng chung nằm trong `shared/`. Product là module mẫu đã tách phần điều phối, giao diện, query/mutation và validation; các module khác được di chuyển dần để giữ nghiệp vụ và giao diện hiện có.

## Cây thư mục

```text
src/
├── App.tsx
├── main.tsx
├── features/
│   ├── returns/                 # Shared Returns domain UI/helpers, public exports via index.ts
│   ├── storefront/
│   │   ├── auth/                 # Login, Register
│   │   ├── catalog/              # Home/catalog, product detail
│   │   ├── chat/                 # Customer text chat, history and SignalR connection
│   │   ├── cart/
│   │   ├── checkout/             # Checkout, checkout result
│   │   ├── orders/               # My orders, order detail
│   │   ├── profile/              # Addresses and customer profile
│   │   ├── returns/              # Customer return list, creation and detail
│   │   └── shipments/            # Shipment tracking
│   └── admin/
│       ├── catalog/              # Products, categories, brands; products/ là module mẫu
│       ├── inventory/            # Stock and transaction/reservation history
│       ├── dashboard/            # Dashboard helpers and owned views
│       ├── users/                # User management
│       ├── chat/                 # Realtime coordinator and components/AdminChatMessage
│       ├── notifications/        # NotificationCenter, guards/helpers, public index
│       ├── suppliers/            # Supplier CRUD and cooperation status
│       ├── goods-receipts/       # Receipt list, draft editor, detail and completion
│       ├── orders/               # Page, orderHelpers, components/, hooks/
│       ├── payments/             # Page, paymentHelpers, components/, hooks/
│       ├── returns/              # Admin return list, inspection and status actions
│       └── shipments/            # Page, shipmentHelpers, components/
├── routes/
│   ├── AppRouter.tsx
│   ├── publicRoutes.tsx
│   ├── clientRoutes.tsx
│   ├── adminRoutes.tsx
│   └── AdminPageChunks.tsx       # Lazy-loaded admin pages
├── shared/
│   ├── auth/                     # Session, authenticated request, cache lifecycle, useStaffAccess
│   ├── api/
│   │   ├── httpClient.ts         # Shared Axios configuration
│   │   ├── dto/                  # Request/response contracts
│   │   └── endpoints/            # Auth, catalog, checkout, inventory and chat APIs
│   ├── components/               # AddressDivisionFields, AdminDataUI
│   ├── hooks/                    # useAddressDivisions
│   ├── chat/                     # Pure message/conversation merge and ordering
│   ├── utils/                    # Status mapping
│   └── layouts/                  # StorefrontLayout, AdminLayout, StorefrontNavigation
└── index.css
```

`Footer` chưa tồn tại trong phiên bản trước khi tái cấu trúc, vì vậy không thêm một footer mới để tránh tự ý thay đổi giao diện. Có thể bổ sung tại `shared/layouts/` khi có thiết kế/nội dung xác nhận.

## API và xác thực

- `shared/api/httpClient.ts` là Axios client dùng chung; endpoint được cấu hình bởi `VITE_API_BASE_URL`, mặc định `/api/v1`. Vite dev proxy chuyển `/api/v1`, `/hubs/chat` và `/hubs/notifications` tới backend local.
- Request/response types nằm trong `shared/api/dto/`; endpoint implementation nằm trong `shared/api/endpoints/`.
- Các feature và layout import endpoint/DTO trực tiếp từ `shared/api/`. Bốn compatibility export trong `services/` đã được xóa sau khi xác minh không còn consumer.
- Logic nghiệp vụ giỏ hàng nằm cạnh feature tại `features/storefront/cart/cartService.ts`; endpoint HTTP giỏ hàng vẫn nằm trong `shared/api/endpoints/cartApi.ts`.
- Không còn demo/mock service trong ứng dụng. Quản trị, địa chỉ, đơn hàng, checkout và tra cứu vận đơn cần access token; truy cập các màn hình này khi chưa đăng nhập sẽ được chuyển tới trang đăng nhập.
- Admin shipment list dùng `GET /shipments` với phân trang (`PageNumber`, `PageSize`) và tìm kiếm (`SearchTerm`); các thao tác tạo/cập nhật/hủy tiếp tục gọi API vận đơn.

### Session và cache

- `shared/auth/authSession.ts` là nguồn đọc/ghi session chung, ưu tiên session storage. `useAuthSession` đăng ký thay đổi trong cùng tab và từ storage event của tab khác. Snapshot ổn định giữa các render; thay đổi hồ sơ hoặc refresh token trong cùng phiên không tạo phiên mới.
- `saveAuthSession(response, rememberMe)` bắt đầu phiên đăng nhập; tham số thứ ba `true` chỉ dành cho refresh của cùng tài khoản. Logout, đổi tài khoản hoặc đăng nhập lại tạo version mới. Consumer import session từ `shared/auth/authSession.ts`, refresh/retry từ `shared/auth/authenticatedRequest.ts` và DTO xác thực từ `shared/api/dto/auth.dto.ts`; các compatibility export tương ứng trong `authApi.ts` đã được xóa.
- `updateSavedProfileDetails` cập nhật tên/số điện thoại trong storage đang giữ token và phát sự kiện hồ sơ như trước. Hàm giữ nguyên token, ID, role và session version; không làm mất cache của tài khoản. Storage lỗi/thiếu user vẫn giữ cách xử lý cũ của Profile.
- `retryWithRefreshedSession` gộp refresh đồng thời theo phiên/token và chỉ thử lại sau HTTP 401. Request/refresh thuộc phiên cũ không được áp dụng kết quả hay gửi lại bằng token của tài khoản mới. Không tự thử lại lỗi mạng hoặc lỗi nghiệp vụ.
- Các consumer của `useAdminRequest` đã chuyển sang `shared/auth/useAuthenticatedRequest.ts`; alias cũ đã được xóa. Hook trả `isCurrentSession` để callback mutation kiểm tra phiên trước khi ghi cache hoặc điều hướng. Các page legacy dùng `retryWithRefreshedSession` từng HTTP operation để giữ nguyên luồng redirect/error của màn hình.
- `main.tsx` gắn lifecycle cache trước khi render. Khi đổi phiên, toàn bộ query/mutation cache được xóa và query đang chạy bị hủy; cache public sẽ tải lại khi cần. `AuthSessionBoundary` trong `AppRouter` remount cây route/layout/page để bỏ state cục bộ của tài khoản trước, giữ nguyên BrowserRouter và điều hướng đang thực hiện. Refresh cùng phiên giữ cache và component state.

### Product: module refactor mẫu

```text
features/admin/catalog/
├── ProductManagementPage.tsx        # Entry cho route cũ
└── products/
    ├── index.ts                    # Public export
    ├── ProductManagement.tsx       # Phối hợp bộ lọc, notice và dialog
    ├── productForm.ts              # Validation, payload và helper hiển thị
    ├── productQueryKeys.ts         # Key theo tài khoản, filter và product
    ├── components/                 # Table, product form, status, variant/image manager
    └── hooks/                      # Query, mutation, form và request adapter
```

- Component giữ markup/class, nội dung tiếng Việt và phân quyền hiện có. Form, biến thể và upload ảnh giữ state trong hook riêng; dữ liệu server dùng React Query.
- Mỗi HTTP operation có xác thực được bọc riêng. Nếu lưu thành công nhưng request tải lại bị 401, chỉ request tải lại được refresh/retry, không gửi lại thao tác lưu đã thành công.
- Query list, resources, variants và images đều có account ID; filter dùng object có tên trường. Optimistic status update có rollback và chỉ cập nhật cache trong cùng phiên. Thay đổi ảnh cập nhật/invalidate các list của tài khoản hiện tại.
- Endpoint, DTO, URL route, giới hạn ảnh 5 MB và điều kiện validation được giữ nguyên. Tham số AbortSignal được bổ sung ở các GET catalog cần hủy request, không đổi contract backend.

### Kiểm tra khi refactor

- `npm run build`: TypeScript và production build.
- `npm run lint`: kiểm tra `src`, `tests` và `vite.config.ts`; không quét skill/tooling cục bộ.
- `npm test`: Node test runner (Node 24+), gồm regression tests cho auth/refresh/cache và Product validation/query keys/optimistic update, cùng các test dashboard và notification.
- Build/test không thay thế kiểm thử với backend thật: kiểm tra đăng nhập/remember-me, đổi tài khoản, tạo/sửa/trạng thái sản phẩm, biến thể và upload/đặt ảnh chính/xóa ảnh trước khi phát hành.

### Quy ước quản trị source

- Route tiếp tục trỏ vào page hiện có. Page điều phối dữ liệu, quyền truy cập và các thao tác; `components/` chứa vùng giao diện hoặc dialog có trách nhiệm rõ ràng; `hooks/` chứa lifecycle/query/form thuộc feature đó. Không tách file chỉ để đạt giới hạn số dòng.
- Orders đặt các panel chi tiết và dialog trong `orders/components`, các hook detail/status/cancel/log trong `orders/hooks`. Payments đặt query trong `payments/hooks`, dialog trong `payments/components`; Shipments đặt các dialog trong `shipments/components`.
- Helper chỉ phục vụ một feature nằm cạnh feature: `orderHelpers`, `paymentHelpers`, `shipmentHelpers`, `catalog/categories/categoryHelpers`, `catalog/brands/brandHelpers`. Giữ riêng các quy tắc khác nhau giữa màn hình, kể cả khi tên trạng thái hoặc cách định dạng trông tương tự.
- Auth storefront dùng `authValidation.ts` cho validation thuần và `auth/components` cho phần giới thiệu. Catalog storefront đặt thông tin thẻ sản phẩm trong `catalog/components/ProductCardDetails.tsx`, cấu hình banner trong `homeBanners.ts`. Các hàm tải dữ liệu và điều hướng giữ chủ sở hữu hiện tại.
- Chat giữ controller realtime tại widget/page; phần hiển thị tin nhắn nằm trong `chat/components`. Không đưa connection, gửi lại, đánh dấu đọc hoặc đổi chế độ vào component hiển thị.
- Khi một feature cần chia sẻ giao diện/API nội bộ với feature khác, dùng public index có chủ đích (Cart, Catalog, Chat, Notifications, Returns). Không thêm barrel cho mọi thư mục hoặc tái xuất toàn bộ implementation.
- `shared/` dành cho mã có consumer thực sự ở nhiều feature. API/DTO vẫn nằm tại `shared/api`; hook phân quyền tại `shared/auth/useStaffAccess.ts`. Không khôi phục các alias `src/services` và `src/hooks` cũ.
- Không xóa asset trong `public/` chỉ vì không thấy import TypeScript: URL có thể đến từ backend, CSS hoặc nội dung cấu hình.

### Nơi sửa từng phần giao diện/nghiệp vụ

| Phân hệ | Component và form thuộc phân hệ | Helper thuần |
|---|---|---|
| Admin Inventory | `inventory/components`: chi tiết, điều chỉnh, ngưỡng cảnh báo, Pager | `inventoryHelpers.ts`, `inventoryTransactionHelpers.ts` |
| Admin Users | `users/components`: chi tiết, trạng thái, vai trò | `userHelpers.ts` |
| Admin Suppliers | `suppliers/components/SupplierForm.tsx` | Form giữ validation và state riêng |
| Admin Goods Receipts | `goods-receipts/components`: ReceiptForm, SupplierSelect, ReceiptBadge | `receiptHelpers.ts` |
| Admin Returns | `returns/components/ReturnActionDialog.tsx` | `returnActionPresentation.ts`; quy tắc dùng chung ở `features/returns` |
| Admin Notifications | `notifications/components`: icon và một dòng thông báo | `notificationUtils.ts`; connection/read/navigation vẫn do NotificationCenter sở hữu |
| Storefront Profile | `profile/components`: sửa hồ sơ, mật khẩu, thêm/sửa/xóa địa chỉ | `profileHelpers.ts`, `addressHelpers.ts` |
| Storefront Checkout | `checkout/components`: địa chỉ, phương thức thanh toán, tổng kết | `checkoutHelpers.ts`, `checkoutResultHelpers.ts`, `shippingFeeRequest.ts` |
| Storefront Orders | `orders/components`: vận chuyển, sản phẩm, địa chỉ, thanh toán, tổng kết, hủy đơn | `orderDetailHelpers.ts`, `myOrdersHelpers.ts`, `paymentCountdown.ts` |
| Storefront Product detail | `catalog/components`: ProductGallery, ProductImageLightbox, ProductSpecifications | `productDetailHelpers.ts` |
| Storefront Tracking | Page giữ tìm kiếm, URL và tải vận đơn | `shipments/trackingHelpers.ts` |
| Admin Category / Brand | `catalog/categories/components`, `catalog/brands/components`: form và xác nhận | `categoryHelpers.ts`, `brandHelpers.ts` |
| Admin Specification | `catalog/specifications/components`: editor và xác nhận xóa | `specifications/specificationHelpers.ts` |
| Storefront Home / Auth | `catalog/components`: HomePromotions, CatalogFilters; `auth/components`: LoginForm, RegisterForm, showcase | Giữ điều phối URL/query/submit tại page; validation ở `authValidation.ts` |
| Admin Chat | `chat/components`: danh sách hội thoại, composer, tin nhắn, lỗi | `adminChatHelpers.ts`; controller REST/SignalR tại page |
| Customer Chat | `chat/components`: danh sách hội thoại, composer, tin nhắn | `customerChatHelpers.ts`, `customerMessagePresentation.ts`; controller tại widget |
| Admin Layout | `shared/layouts/AdminLayout.tsx`: session, logout, layout | `shared/layouts/adminNavigation.ts`: menu, breadcrumb, chính sách role |

Các component vừa tách giữ nguyên DOM/class/text, field attributes, handler và điều kiện hiển thị của trang trước đó. Quyền truy cập, submit API, refresh/retry, Escape/scroll lock và điều phối dữ liệu vẫn giữ chủ sở hữu hiện tại. Không chuyển toàn bộ controller sang hook chỉ để làm page ngắn hơn. Test regression trong `tests/` được giữ lại và không thuộc bundle production.

## Chat tư vấn khách hàng

- Widget nằm trong `features/storefront/chat/`, chỉ gọi API cho tài khoản có role `CUSTOMER`; API REST dùng `shared/api/endpoints/chatApi.ts` và DTO tại `shared/api/dto/chat.dto.ts`.
- Hội thoại được tạo khi khách chủ động chọn bắt đầu; widget tải danh sách và khôi phục hội thoại gần nhất theo tài khoản. Tin nhắn được khử trùng theo ID, gộp theo revision, hiển thị cũ đến mới và tải trang cũ hơn.
- Realtime dùng `@microsoft/signalr` tại `/hubs/chat`, token lấy mới qua `getCurrentAccessToken()`, tự reconnect và đồng bộ danh sách/trạng thái/tin mới nhất sau reconnect. Vite dev proxy `/hubs/chat` tới backend local.
- Backend xử lý AI sau khi lưu tin khách; trạng thái “đang soạn” chỉ được theo dõi cho lần gửi hiện tại trên client. Khi gửi mất mạng, frontend đối chiếu lịch sử và giữ nội dung nếu chưa xác định được kết quả; không tự gửi lại.
- Phiên bản hiện tại chỉ gửi văn bản (`attachmentUrl: null`); nút đính kèm bị ẩn vì frontend chưa có uploader Cloudinary dùng chung hoặc endpoint upload chat phù hợp. Tin ảnh cũ từ hội thoại vẫn chỉ render khi URL HTTPS thuộc `res.cloudinary.com`.
- Backend chỉ cung cấp ngữ cảnh theo biến thể được chọn/gần nhất; chat không hỗ trợ AI tìm kiếm toàn catalog bằng câu hỏi tự do. Tư vấn theo biến thể được mở từ trang chi tiết sẽ gửi đúng ID biến thể đã chọn.

## Chat hỗ trợ quản trị

- `/admin/chat` cung cấp danh sách hội thoại, lịch sử phân trang, đánh dấu đã đọc, tiếp nhận (`begin-human-support`), gửi tin nhắn và kết thúc hỗ trợ (`end-human-support`). Tin nhắn mới và thao tác hỗ trợ được đồng bộ qua `ChatUpdated`/`SupportRequested`; reconnect chỉ đồng bộ dữ liệu, không gửi lại tin hoặc tự kết thúc hỗ trợ.
- Bộ lọc và tìm kiếm chỉ chạy trên các hội thoại đã tải bằng trang API; tải thêm để mở rộng tập cục bộ. Con số trên màn hình chỉ là số đã tải, không phải tổng toàn hệ thống. Backend chưa có endpoint tìm kiếm/lọc quản trị.
- Giao diện cho phép `ADMIN`, `OWNER` và `WAREHOUSE_STAFF` dùng chung hộp thư hỗ trợ. Backend chưa có phân công hoặc khóa hội thoại, nên `HUMAN_ACTIVE` chỉ báo có hỗ trợ người thật, không xác định nhân viên cụ thể. `isReadByAdmin` là cờ đọc chung của bộ phận.
- Composer quản trị hiện chỉ gửi văn bản (`attachmentUrl: null`). Không dùng uploader ảnh sản phẩm để tải ảnh chat; ảnh Cloudinary hợp lệ đã có trong lịch sử vẫn hiển thị. Backend chưa cung cấp tra cứu sản phẩm theo `productVariantId`, nên giao diện hiển thị mã biến thể thay vì tên/ảnh sản phẩm.
- Backend chưa có thao tác quản trị chạy lại AI hoặc tìm kiếm AI toàn catalog; giao diện không mô phỏng các chức năng này. Tin hệ thống, bao gồm thông báo AI tạm thời không thể trả lời, được giữ riêng với tin tư vấn.

## Notifications quản trị

- Chuông trong `AdminLayout` kết nối cho `ADMIN`, `OWNER` và `WAREHOUSE_STAFF`. Nhân viên kho nhận `CHAT_SUPPORT_REQUESTED`; REST client nằm tại `shared/api/endpoints/notificationsApi.ts`, DTO tại `shared/api/dto/notifications.dto.ts`, realtime dùng `/hubs/notifications`.
- Badge lấy từ `GET /notifications/unread-count`; danh sách dùng phân trang REST. Trạng thái đọc là riêng theo tài khoản quản trị và đồng bộ giữa các tab bằng `NotificationsChanged`, không dùng cờ `isRead` hay trạng thái đọc hội thoại chat.
- `ORDER_CREATED` chỉ báo đơn mới đang chờ thanh toán; `CHAT_SUPPORT_REQUESTED` báo khách thực sự yêu cầu hỗ trợ. Chat `SupportRequested` vẫn cập nhật hội thoại nhưng không tạo toast thứ hai; toast chuông lấy từ `NotificationCreated`.
- Thông báo `Order` mở `/admin/orders/:id`; thông báo `Conversation` mở `/admin/chat?conversationId=:id`. Đọc thông báo không thay đổi trạng thái nghiệp vụ của đơn hoặc hội thoại.

## Lộ trình di chuyển an toàn

1. **Chốt baseline**: chạy `npm run build`, ghi nhận các luồng hiện có và giữ nguyên các thay đổi chưa commit. Không đổi API nghiệp vụ hay DTO trong bước di chuyển.
2. **Nhóm màn hình theo feature**: chuyển `pages/` sang `features/storefront/{auth,catalog,cart,checkout,orders,profile,shipments}` và `features/admin/{catalog,inventory,orders,payments,shipments}`. Chỉ cập nhật import path; giữ nguyên nội dung trang.
3. **Tách routing/layout**: chuyển route declarations sang `routes/`, giữ URL hiện tại, tải lazy các màn hình admin, đưa Navigation/Search vào `shared/layouts/`. Các page có dữ liệu tài khoản chuyển khách chưa đăng nhập tới login.
4. **Tách hạ tầng API**: Axios client, endpoint modules và DTO nằm tại `shared/api/`; các alias `services/` đã được loại bỏ. Auth/session/refresh import trực tiếp từ chủ sở hữu trong `shared/auth/`; Inventory DTO import từ `shared/api/dto/inventory.dto.ts`.
5. **Tích hợp backend theo feature**: xác minh method, path, auth, request/response contract từng endpoint với backend trước khi thêm hoặc đổi API client.
6. **Xác minh từng lát cắt**: sau mỗi lần chuyển feature, chạy build và kiểm tra route storefront/admin tương ứng; chỉ xóa thư mục tương thích khi không còn imports tham chiếu.

Admin routes được bảo vệ bởi `AdminLayout`; các trang tài khoản storefront tự chuyển tới login khi thiếu access token.

## Nhà cung cấp và nhập kho

- `/admin/suppliers`: tìm kiếm/lọc/phân trang, tạo, sửa, ngưng và khôi phục hợp tác.
- `/admin/goods-receipts`: danh sách có bộ lọc nhà cung cấp, trạng thái và khoảng ngày tạo; `/create`, `/:id`, `/:id/edit` phục vụ tạo nháp, xem và sửa.
- Nhân viên kho tra cứu nhà cung cấp, xem và tạo phiếu nháp. Chủ shop và quản trị viên được sửa, hủy và xác nhận phiếu. Hai module dùng `suppliersApi.ts` và `goodsReceiptsApi.ts` qua Axios client chung. Không có dữ liệu demo hoặc fallback cục bộ.
- `useAuthenticatedRequest` dùng cơ chế refresh token hiện có; query cache tách theo tài khoản. `AdminDataUI` chứa dialog, phân trang và phản hồi dùng chung cho hai feature.
- Chỉ phiếu `Draft` có thể sửa/hoàn thành/hủy. Hoàn thành gọi backend để cập nhật tồn kho; frontend không tự cộng tồn. Lỗi nghiệp vụ được hiển thị từ Problem Details của API.

## Trả hàng

- `/orders/:orderId/returns/create`: tạo yêu cầu từ đơn có trạng thái `Delivered` hoặc `Completed`; chọn dòng hàng, số lượng, tình trạng và lý do.
- `/profile/returns`, `/profile/returns/:id`: danh sách cá nhân với bộ lọc trạng thái, chi tiết và tiến trình xử lý.
- `/admin/returns`, `/admin/returns/:id`: danh sách và xử lý yêu cầu; nhân viên kho được tra cứu, đánh dấu phiếu đã duyệt là đang hoàn hàng và nhận hàng trả. Các bước duyệt, từ chối và hoàn tất dành cho `OWNER`/`ADMIN`. Các trang Admin tiếp tục lazy loading.
- DTO và HTTP requests nằm tại `shared/api/dto/returns.dto.ts` và `shared/api/endpoints/returnsApi.ts`. Mọi request có Bearer token, dùng refresh session hiện có; cache phân biệt tài khoản và danh sách khách hàng/Admin.
- `features/returns/index.ts` là public API của phần nghiệp vụ chung cho storefront và admin (badge, danh sách, chi tiết, điều kiện thao tác). Mỗi phía giữ trang và biểu mẫu riêng; không import nội bộ của feature khác.
- Kiểm kho gửi toàn bộ return items với `returnItemId`, tình trạng thực tế, số lượng nhập lại kho và ghi chú. Tồn kho do backend cập nhật; số lượng mặc định là 0 để Admin xác nhận thực tế.
- Lỗi API được hiển thị từ `detail`; `409` tải lại chi tiết và danh sách để cập nhật thao tác hợp lệ. Không tự thử lại mutation hoặc suy diễn số tiền hoàn từ đơn giá sản phẩm.
- Timeline dùng các mốc API cung cấp; không tạo ngày vận chuyển/từ chối vì contract không có các trường đó, và cho phép nhận trực tiếp từ `Approved`.

## Tiến độ clean code tiếp nối

Tiến độ và phần chưa hoàn thành được ghi tại `../docs/clean-code-progress.md`. Admin Orders đã tách helper nghiệp vụ thuần, hook lịch sử thanh toán, hook đọc chi tiết đơn/thanh toán/vận đơn và các dialog log/hủy/chuyển trạng thái. Các bước di chuyển này giữ nguyên markup, trạng thái loading/error và trình tự request; chưa coi toàn bộ Orders là hoàn thành refactor theo Product.

## Ranh giới module và helper dùng chung

- Cart và Chat storefront công bố public exports qua `index.ts`; các feature khác dùng public API này thay cho import service/hook/event nội bộ. Catalog cũng công bố category tree/path/hook qua public index cho layout.
- `shared/chat/chatState.ts` chỉ chứa ba phép xử lý thuần được cả Admin và Customer sử dụng: chọn revision hội thoại, sắp xếp hội thoại, gộp/khử trùng và sắp xếp tin nhắn. Kết nối, reconnect, phân trang, draft, scroll và đối chiếu gửi mất mạng vẫn do từng UI sở hữu.
- `shared/hooks/useAddressDivisions.ts` quản lý query danh mục địa chỉ phụ thuộc mã tỉnh/quận. GET hỗ trợ AbortSignal, không tự retry/focus/reconnect và không giữ cache sau khi hết consumer. UI giữ lựa chọn đã lưu và thông báo lỗi đã latch tới khi remount.
- `useOrderStatusForm` và `useOrderCancellation` sở hữu state form/submit/error, dùng validator thuần trong `orderHelpers.ts`. Page tiếp tục chịu trách nhiệm phối hợp cập nhật danh sách/chi tiết và thông báo sau thành công.
- Các file service/category helper chỉ có TypeScript được đổi đuôi `.ts`. Chưa bật strict toàn ứng dụng và chưa đổi backend, UI hoặc URL route.
