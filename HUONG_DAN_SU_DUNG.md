# Hướng dẫn Cài đặt & Đồng bộ Dữ liệu — Sổ Doanh Thu S1a-HKD v2.0.0

**Phát triển bởi:** Á Châu Mobile  
**Chuẩn mẫu biểu:** Thông tư 152/2025/TT-BTC (Sổ chi tiết doanh thu bán hàng hóa, dịch vụ — Mẫu số S1a-HKD)  
**Nguyên tắc hoạt động:** 100% ngoại tuyến (offline), dữ liệu lưu trực tiếp trên thiết bị của bạn, không gửi lên máy chủ.

---

## Phần 1 — Cài đặt trên Android & HarmonyOS NEXT / 7.0

### 1.1. Android thông thường (Android 8.0 trở lên)
1. Tải file cài đặt **`S1a-HKD_2.0.0_android.apk`** về điện thoại.
2. Mở file `.apk` vừa tải trong **Quản lý tệp** hoặc mục **Tải xuống (Downloads)**.
3. Nếu máy hỏi quyền cài đặt, bật **"Cho phép cài từ nguồn này"** (*Allow from this source*), rồi bấm **Cài đặt**.
4. **Xử lý cảnh báo Google Play Protect** *(nếu xuất hiện vì app cài trực tiếp, không qua CH Play)*:
   - Bấm **Xem thêm chi tiết** (*More details*) → chọn **Vẫn cài đặt** (*Install anyway*).
5. **Cập nhật phiên bản mới:** Chỉ cần tải file `.apk` bản mới và **cài đè trực tiếp** (không cần gỡ bản cũ) → toàn bộ dữ liệu sổ sách được giữ nguyên.

### 1.2. Huawei HarmonyOS NEXT / 7.0
1. Tải file **`S1a-HKD_2.0.0_android.apk`** về máy.
2. Mở ứng dụng **Quản lý tệp (Files)**, chọn file `.apk` và mở bằng **EasyAbroad** hoặc **DroiTong (卓易通)** để cài đặt.
3. **Ưu điểm:** Không cần bật *Chế độ nhà phát triển (Developer Mode)* nên **VNeID** và các **ứng dụng ngân hàng** vẫn hoạt động hoàn toàn bình thường.

---

## Phần 2 — Cài đặt trên Windows PC (Đảm bảo KHÔNG mất dữ liệu)

### 2.1. Cài đặt mới
1. Chạy file cài đặt **`So Doanh Thu S1a-HKD_2.0.0_x64-setup.exe`** và làm theo hướng dẫn trên màn hình.
2. Mở ứng dụng **Sổ Doanh Thu S1a-HKD** từ màn hình Desktop hoặc Start Menu.

### 2.2. Cơ chế tự động lưu an toàn trên Windows
- Mọi thay đổi sổ sách đều được ứng dụng **tự lưu nguyên tử (atomic save)** ra file **`SO_S1A_Backup.json`** nằm **ngay cạnh file `.exe`** của ứng dụng *(trường hợp thư mục cài đặt không có quyền ghi, ứng dụng tự động lưu dự phòng trong thư mục AppData của Windows)*.
- Để mở nhanh đúng nơi chứa file này: vào **Cài đặt** → mục **DỮ LIỆU & QUYỀN RIÊNG TƯ** → xem dòng *"Đang tự động lưu tại:"* và bấm nút **Mở thư mục lưu**.

### 2.3. Quy trình Nâng cấp / Cài lại Windows / Đổi máy tính (100% không mất dữ liệu)
- **Khi nâng cấp bản mới trên cùng máy tính:**
  1. Nên sao chép dự phòng file `SO_S1A_Backup.json` (hoặc bấm **Xuất file sao lưu (JSON)**) ra ổ D / USB cho chắc chắn.
  2. Chạy file `.exe` bản mới để **cài đè vào đúng thư mục cũ** → file `SO_S1A_Backup.json` cạnh `.exe` được giữ nguyên và tự động nạp lại khi mở app.
- **Khi gỡ cài đặt, cài lại Windows hoặc đổi sang máy tính khác:**
  1. **Trước khi gỡ app hoặc cài lại Win:** Bắt buộc sao lưu file `SO_S1A_Backup.json` (bấm **Mở thư mục lưu** rồi copy file ra ổ khác / USB / Zalo, hoặc bấm **Xuất file sao lưu (JSON)**).
  2. Sau khi cài xong Windows và cài lại ứng dụng mới, mở app → vào **Cài đặt** → **DỮ LIỆU & QUYỀN RIÊNG TƯ** → bấm **Nhập dữ liệu từ file JSON** (hoặc kéo thả file `.json` vào thẳng cửa sổ ứng dụng).
- **Nếu lỡ cài bản mới sang thư mục khác làm sổ bị trống:**
  - Không sao cả! Dữ liệu vẫn nằm trong file `SO_S1A_Backup.json` ở thư mục cài đặt cũ (hoặc bản sao lưu bạn đã xuất). Bạn chỉ cần copy file đó đặt vào cạnh file `.exe` mới, hoặc vào **Cài đặt** → **Nhập dữ liệu từ file JSON** để khôi phục lại 100%.

---

## Phần 3 — Cài đặt trên iOS (iPhone / iPad)

1. Mở trình duyệt **Safari** trên iPhone/iPad và truy cập địa chỉ:  
   **`https://gsmclub.github.io/s1a-hkd/`**
   > **Lưu ý quan trọng:** **KHÔNG** mở trực tiếp trong trình duyệt nhúng của Zalo/Facebook. Nếu nhận link qua Zalo, hãy bấm dấu `...` (hoặc biểu tượng Safari) chọn **Mở bằng Safari**.
2. Bấm nút **Chia sẻ (Share)** (biểu tượng ô vuông có mũi tên hướng lên ở thanh dưới cùng).
3. Vuốt xuống và chọn **Thêm vào Màn hình chính** (*Add to Home Screen*) → bấm **Thêm (Add)**.
4. Quay ra Màn hình chính, bấm mở biểu tượng **S1a-HKD** **1 lần duy nhất khi có mạng** để iPhone tự tải và lưu bộ nhớ đệm (cache).
5. Từ lần sau trở đi, ứng dụng chạy **100% offline vĩnh viễn**, không bị hết hạn 7 ngày như cách cài file IPA ngoài.

> **Lưu ý trên iOS:** Không bấm *Xóa lịch sử và dữ liệu trang web* của Safari trong Cài đặt iPhone khi bạn chưa xuất file sao lưu JSON, vì thao tác đó có thể xóa dữ liệu lưu cục bộ của ứng dụng web.

---

## Phần 4 — Cách xuất & đồng bộ dữ liệu (`SO_S1A_Backup.json`) giữa PC ↔ Android/HarmonyOS ↔ iOS

Cả 3 nền tảng dùng chung một định dạng file sao lưu duy nhất: **`SO_S1A_Backup.json`** (dung lượng tối đa 5 MB).

### Bước 1: Lấy (xuất) file sao lưu từ máy nguồn

- **Từ Android / HarmonyOS:**
  1. Mở ứng dụng → vào mục **Cài đặt** → kéo xuống phần **DỮ LIỆU & QUYỀN RIÊNG TƯ**.
  2. Bấm nút **Xuất file sao lưu (JSON)**.
  3. Mở ứng dụng **Quản lý tệp** → vào thư mục **`Downloads/S1a-HKD/`** để lấy file `.json` (gửi qua Zalo Cloud của tôi, Email, Bluetooth, v.v.).

- **Từ iOS (iPhone / iPad):**
  1. Mở ứng dụng → vào **Cài đặt** → phần **DỮ LIỆU & QUYỀN RIÊNG TƯ**.
  2. Bấm nút **Xuất file sao lưu (JSON)** → xác nhận **Tải về (Download)**.
  3. Mở ứng dụng **Tệp (Files)** trên iPhone → vào mục **Tải về (Downloads)** *(trong Trên iPhone hoặc iCloud Drive)* → chọn file `.json` và gửi qua Zalo / AirDrop / Email.

- **Từ Windows PC:**
  - **Cách 1 (nhanh nhất):** Vào **Cài đặt** → **DỮ LIỆU & QUYỀN RIÊNG TƯ** → bấm **Mở thư mục lưu** → lấy trực tiếp file **`SO_S1A_Backup.json`** đang nằm cạnh file `.exe`.
  - **Cách 2:** Bấm nút **Xuất file sao lưu (JSON)** ngay trong mục **DỮ LIỆU & QUYỀN RIÊNG TƯ** để lưu ra vị trí mong muốn.

### Bước 2: Nhập (khôi phục) vào thiết bị đích

1. Lưu file `.json` vừa nhận về thiết bị đích (PC, Android/HarmonyOS hoặc iPhone/iPad).
2. Mở ứng dụng Sổ Doanh Thu S1a-HKD → vào **Cài đặt** → mục **DỮ LIỆU & QUYỀN RIÊNG TƯ**.
3. Bấm **Nhập dữ liệu từ file JSON** *(Chạm để chọn file sao lưu .json, tối đa 5 MB)* và chọn file vừa tải.  
   *(Trên Windows PC, bạn cũng có thể kéo thả trực tiếp file `.json` vào giữa cửa sổ ứng dụng).*

### Lưu ý quan trọng khi đồng bộ
- **Ghi đè dữ liệu:** Thao tác **Nhập dữ liệu từ file JSON** sẽ **thay thế toàn bộ dữ liệu hiện tại** trên máy nhận. Hãy luôn kiểm tra đúng file sao lưu mới nhất trước khi nhập (nên xuất dự phòng máy nhận trước nếu đang có dữ liệu quan trọng).
- **Tương thích phiên bản cũ:** File sao lưu từ các phiên bản cũ hơn vẫn nhập bình thường vào v2.0.0 và tự động tương thích cơ chế tách **Tiền mặt / Chuyển khoản**.
- **Nút xóa dữ liệu:** Chỉ bấm **Xóa toàn bộ dữ liệu** khi bạn thực sự muốn làm trống sổ từ đầu và đã sao lưu file JSON an toàn.
