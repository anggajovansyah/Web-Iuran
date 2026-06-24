import sqlite3
import os

db_path = os.path.join(os.path.dirname(__file__), "backend", "sql_app.db")
if not os.path.exists(db_path):
    print("Database not found at", db_path)
else:
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    print("--- TAGIHAN ---")
    try:
        for row in cursor.execute("SELECT id, user_id, status_tagihan, total_terbayar FROM tagihan_iuran"): print(row)
    except Exception as e: print(e)
    print("--- TRANSAKSI ---")
    try:
        for row in cursor.execute("SELECT id, status_transaksi, nominal_bayar FROM transaksi_iuran"): print(row)
    except Exception as e: print(e)
