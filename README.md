# Sổ Doanh Thu S1a-HKD (Thông tư 152/2025/TT-BTC)

Ứng dụng ghi chép **Sổ chi tiết doanh thu bán hàng hóa, dịch vụ (Mẫu S1a-HKD)** dành cho Hộ kinh doanh / Cá nhân kinh doanh tại Việt Nam — **miễn phí hoàn toàn, không quảng cáo, 100% offline** trên thiết bị.

Phát triển bởi **Á Châu Mobile** (Phường Sơn Tây, Hà Nội).

---

## Tải về & Sử dụng (v2.0.0)

| Nền tảng | Cách cài đặt / Tải về | Ghi chú |
| :--- | :--- | :--- |
| **Windows PC** | [Tải bộ cài `.exe` tại Releases](https://github.com/GSMClub/s1a-hkd-desktop/releases/latest) | Tự lưu `SO_S1A_Backup.json` cạnh file `.exe` |
| **macOS (M1–M4 & Intel)** | [Tải bộ cài `.dmg` Universal tại Releases](https://github.com/GSMClub/s1a-hkd-desktop/releases/latest) | Tự lưu tại `Documents/S1a-HKD/SO_S1A_Backup.json` |
| **Android & HarmonyOS NEXT** | [Tải file `.apk` tại Releases](https://github.com/GSMClub/s1a-hkd-desktop/releases/latest) | Không cần quyền Internet; HarmonyOS cài qua EasyAbroad/DroiTong |
| **iOS (iPhone / iPad)** | Mở **[gsmclub.github.io/s1a-hkd](https://gsmclub.github.io/s1a-hkd/)** bằng **Safari** | Chọn *Chia sẻ → Thêm vào Màn hình chính* (chạy offline vĩnh viễn) |

> Xem hướng dẫn cài đặt & đồng bộ dữ liệu chi tiết: **[huong-dan.html](https://gsmclub.github.io/s1a-hkd/huong-dan.html)**

---

## Tính năng chính

- **100% Offline & Riêng tư:** Không cần tài khoản, không gửi dữ liệu lên máy chủ. Toàn bộ sổ sách nằm trực tiếp trên máy của bạn.
- **Tách 2 cột Tiền mặt / Chuyển khoản:** Nhập song song 2 ô, tự động tổng hợp và tương thích ngược với dữ liệu cũ.
- **Tìm kiếm toàn cục (`Ctrl + K` / `Cmd + K`):** Tìm xuyên suốt tất cả các tháng, năm (hỗ trợ tiếng Việt không dấu, tìm theo số tiền, ngày tháng) và tự động cộng tổng kết quả.
- **Xuất Excel (`.xlsx`) & Xem/In A4 chuẩn mẫu S1a-HKD:** Đầy đủ thông tin hộ kinh doanh, kỳ kê khai, gộp cột chuẩn mẫu biểu.
- **Lịch thuế & Nhắc lịch (`.ics`):** Theo dõi hạn kê khai và xuất lịch nhắc sang điện thoại/máy tính.
- **Đồng bộ đa thiết bị qua `SO_S1A_Backup.json`:** Xuất/nhập file sao lưu JSON qua lại mượt mà giữa PC, Mac, Android và iPhone.

---

## Lưu ý lần đầu mở app

- **macOS:** Do ứng dụng cộng đồng chưa ký Apple Developer, lần đầu mở nếu máy cảnh báo chặn, vào *Cài đặt hệ thống → Quyền riêng tư & Bảo mật → Vẫn mở (Open Anyway)* (hoặc chạy `xattr -cr "/Applications/So Doanh Thu S1a-HKD.app"` trong Terminal).
- **Android:** Cho phép cài từ nguồn ngoài; nếu Play Protect hiện cảnh báo, chọn *Xem thêm chi tiết → Vẫn cài đặt*.

---

## Miễn trừ trách nhiệm & Giấy phép mã nguồn mở

- Đây là ứng dụng cộng đồng miễn phí hỗ trợ ghi chép theo biểu mẫu ban hành kèm Thông tư 152/2025/TT-BTC, **không phải** phần mềm chính thức của Cơ quan Thuế. Hộ kinh doanh tự kiểm tra tính chính xác của số liệu và lưu trữ tài liệu tối thiểu 5 năm theo quy định.
- Sử dụng các thư viện mã nguồn mở: [Tauri v2](https://v2.tauri.app/) (MIT/Apache-2.0), [Lucide Icons](https://lucide.dev/) (ISC), [SheetJS Community Edition](https://sheetjs.com/) (Apache-2.0).
<img width="859" height="1028" alt="PC3-1" src="https://github.com/user-attachments/assets/bb0cd00f-d192-46bc-aef1-b758f5087371" />
<img width="859" height="1030" alt="PC3" src="https://github.com/user-attachments/assets/aea1acaf-bca0-4bcd-b74a-21331cd410a4" />
<img width="860" height="1033" alt="PC2" src="https://github.com/user-attachments/assets/fd52d4f5-1fb8-4476-b6fa-2d52a9c8af61" />
<img width="860" height="1031" alt="PC1" src="https://github.com/user-attachments/assets/84bb19d7-edd6-48d0-8821-7229e431f2a6" />
<img width="858" height="1032" alt="PC5-1" src="https://github.com/user-attachments/assets/f8bd4be6-bf59-4a6c-8834-4dad793fea37" />
<img width="860" height="1031" alt="PC5" src="https://github.com/user-attachments/assets/f2a12cd8-99b2-4943-9f63-0e78ed0f994d" />
<img width="857" height="1029" alt="PC4-3" src="https://github.com/user-attachments/assets/9406fab5-0f6c-46c5-a96b-d388b58876aa" />
<img width="857" height="1027" alt="PC4-2" src="https://github.com/user-attachments/assets/1f302a4f-5218-4f42-8e5a-a9be0e46580d" />
<img width="860" height="1027" alt="PC4-1" src="https://github.com/user-attachments/assets/1bf1252d-2591-45a1-813b-ed0691dc7d3e" />
<img width="859" height="1031" alt="PC4" src="https://github.com/user-attachments/assets/d06bce00-38f1-426c-a53c-6fe4e175f14b" />
