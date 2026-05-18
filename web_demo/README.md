# CVRP Web Demo (Local)

Web demo local cho dự án DAA CVRP, tái sử dụng trực tiếp code/pipeline hiện có trong `src/`.

## Tính năng
- Chọn dữ liệu `random` hoặc `CVRPLIB` (từ `Vrp-All/` hoặc `datasets/`)
- Chạy 1 thuật toán: Greedy / Clarke-Wright / Sweep
- Compare cả 3 thuật toán trên cùng dữ liệu
- Hiển thị đủ tiêu chí báo cáo: `time_ms`, `cost`, `valid_capacity`, `vehicles`
- Trực quan route trên canvas (depot + tuyến)

## Cài đặt
Từ thư mục project gốc:

```bash
pip install -r requirements.txt
pip install fastapi uvicorn jinja2
```

## Chạy local
```bash
python -m uvicorn web_demo.app:app --reload
```

Mở trình duyệt: `http://127.0.0.1:8000`

## API chính
- `GET /api/health`
- `GET /api/datasets`
- `POST /api/solve`
- `POST /api/compare`

## Ghi chú
- Demo được tối ưu cho trình bày môn học: nhanh, dễ dùng, bám sát thuật toán và benchmark hiện có.
- Không sửa logic cốt lõi trong `src/`.
