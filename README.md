# GearForge — Tech & Gaming Gear E-Commerce

[![CI](https://github.com/TranviethuongPRO/gearforge-ecommerce/actions/workflows/ci.yml/badge.svg)](https://github.com/TranviethuongPRO/gearforge-ecommerce/actions/workflows/ci.yml)
[![CD](https://github.com/TranviethuongPRO/gearforge-ecommerce/actions/workflows/cd.yml/badge.svg)](https://github.com/TranviethuongPRO/gearforge-ecommerce/actions/workflows/cd.yml)

Nền tảng thương mại điện tử chuyên thiết bị công nghệ & gaming gear (bàn phím cơ, chuột gaming, tai nghe, màn hình) xây dựng với **Spring Boot 3**, **PostgreSQL 16**, **Redis 7**, và **React + TypeScript + Tailwind CSS**.

## Yêu cầu hệ thống

- **Docker & Docker Compose** (chạy PostgreSQL 16 & Redis 7)
- **Java 21** & **Maven 3.9+** (chạy Backend)
- **Node.js 20+** & **npm** (chạy Frontend)

## 1. Khởi chạy hạ tầng (PostgreSQL & Redis)

Tạo file `.env` từ mẫu (tùy chọn nếu muốn tùy chỉnh biến môi trường) và khởi chạy Docker Compose ở thư mục gốc:

```bash
cp .env.example .env
docker compose up -d
```

Mặc định:
- PostgreSQL: `localhost:5432` (database `gearforge`, user `gearforge`, password `gearforge123`)
- Redis: `localhost:6379`

## 2. Khởi chạy Backend (Spring Boot 3)

```bash
cd backend
mvn spring-boot:run
```

- API Base URL: `http://localhost:8080/api/v1`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Flyway tự động chạy migration và seed dữ liệu mẫu (danh mục, thương hiệu, sản phẩm, biến thể và tài khoản Admin).

## 3. Khởi chạy Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

- Ứng dụng Storefront: `http://localhost:5173`
- Admin Portal: `http://localhost:5173/admin`

## 4. Tài khoản Admin mặc định

| Trường | Giá trị |
| --- | --- |
| Email | `admin@gearforge.vn` |
| Mật khẩu | `Admin@123` |
| Quyền | `ADMIN` |

Sau khi đăng nhập bằng tài khoản Admin, nút **Quản trị** sẽ hiển thị trên thanh Header để truy cập Dashboard (`/admin`), Quản lý sản phẩm (`/admin/products`) và Quản lý đơn hàng (`/admin/orders`).

## 5. Thanh toán VNPay Sandbox & Chế độ giả lập

Backend hỗ trợ 2 chế độ khi người dùng chọn phương thức thanh toán **VNPay**:

1. **Chế độ giả lập (mặc định khi chưa cấu hình key):**
   - Để trống `VNPAY_TMN_CODE` và `VNPAY_HASH_SECRET`.
   - Sau khi đặt đơn VNPay, hệ thống chuyển sang trang giả lập kết quả (`/payment/vnpay-return`) cho phép chọn **Thanh toán thành công** hoặc **Thanh toán thất bại** (gọi `POST /api/v1/payments/vnpay/simulate`) để kiểm thử luồng cập nhật trạng thái đơn và hoàn tồn kho.
2. **VNPay Sandbox thật:**
   - Cấu hình các biến môi trường sau trước khi chạy Backend:
     ```env
     VNPAY_TMN_CODE=<mã_tmn_sandbox>
     VNPAY_HASH_SECRET=<chuỗi_bí_mật_hmac_sha512>
     VNPAY_PAY_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
     VNPAY_RETURN_URL=http://localhost:5173/payment/vnpay-return
     ```
   - Backend sẽ ký URL bằng `HMAC-SHA512`, điều hướng tới cổng VNPay Sandbox và xác thực chữ ký trả về qua `GET /api/v1/payments/vnpay/return`.

## Kiểm thử nhanh (Build & Lint)

```bash
# Frontend
cd frontend
npm run lint
npm run build

# Backend
cd backend
mvn test
```

## 6. CI/CD & Triển khai Production (GitHub Actions + GHCR)

Dự án đã tích hợp sẵn pipeline CI/CD bằng **GitHub Actions**:

- **CI (`.github/workflows/ci.yml`)** — tự động chạy trên mỗi `push` / `pull_request` vào nhánh `main`:
  - `backend`: Build & chạy toàn bộ 49 unit/WebMvc tests (`mvn -B test`) + đóng gói JAR trên Java 21.
  - `frontend`: `npm ci`, `npm run lint`, `tsc -b --noEmit`, `npm run build` và `npm audit --audit-level=high` trên Node 22.
  - `docker-verify`: Xác minh build multi-stage `backend/Dockerfile` và `frontend/Dockerfile`.
- **CD (`.github/workflows/cd.yml`)** — tự động đóng gói và đẩy Docker image lên **GitHub Container Registry (GHCR)** khi push vào `main` hoặc gắn tag `v*.*.*`:
  - `ghcr.io/tranviethuongpro/gearforge-backend:latest` (và tag `sha-<commit>`, semver)
  - `ghcr.io/tranviethuongpro/gearforge-frontend:latest`
- **Dependabot (`.github/dependabot.yml`)**: Tự động kiểm tra cập nhật dependencies hàng tuần cho Maven, npm và GitHub Actions.

### Chạy Production Stack với Docker Compose
```bash
docker compose -f docker-compose.prod.yml up -d
```
*(Yêu cầu cung cấp `POSTGRES_PASSWORD` và `JWT_SECRET` trong `.env`; muốn rollback phiên bản cũ chỉ cần đặt `IMAGE_TAG=sha-<commit>`.)*
