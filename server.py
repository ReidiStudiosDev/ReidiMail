#!/usr/bin/env python3
"""ReidiMail 1.0 - internal mail prototype. Python standard library only."""
import os, json, sqlite3, secrets, hashlib, hmac, time, re
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse
from http.cookies import SimpleCookie
from pathlib import Path

ROOT = Path(__file__).parent
DB = ROOT / "reidimail.db"
HOST = os.environ.get("RSMAIL_HOST", "0.0.0.0")
PORT = int(os.environ.get("PORT", "8000"))
ADMIN_EMAIL = "reidistudios@rsmail.com"
ADMIN_PASSWORD = os.environ.get("RSMAIL_ADMIN_PASSWORD", "ChangeMe-123!")
SESSION_SECONDS = 60 * 60 * 24 * 7

def connect():
    c = sqlite3.connect(DB)
    c.row_factory = sqlite3.Row
    c.execute("PRAGMA foreign_keys=ON")
    return c

def hash_password(password, salt=None):
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 240000)
    return salt.hex() + "$" + digest.hex()

def verify_password(password, encoded):
    try:
        salt_hex, digest_hex = encoded.split("$", 1)
        salt = bytes.fromhex(salt_hex)
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 240000)
        return hmac.compare_digest(actual.hex(), digest_hex)
    except Exception:
        return False

def init_db():
    with connect() as c:
        c.executescript("""
        CREATE TABLE IF NOT EXISTS users(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          display_name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          is_admin INTEGER NOT NULL DEFAULT 0,
          created_at INTEGER NOT NULL,
          birth_date TEXT NOT NULL DEFAULT '',
          phone TEXT NOT NULL DEFAULT '',
          avatar TEXT NOT NULL DEFAULT ''
        );
        CREATE TABLE IF NOT EXISTS sessions(
          token TEXT PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          expires_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS messages(
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          sender_id INTEGER NOT NULL REFERENCES users(id),
          recipient_id INTEGER NOT NULL REFERENCES users(id),
          subject TEXT NOT NULL,
          body TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          is_read INTEGER NOT NULL DEFAULT 0,
          is_broadcast INTEGER NOT NULL DEFAULT 0
        );
        CREATE INDEX IF NOT EXISTS idx_recipient ON messages(recipient_id, created_at DESC);
        """)
        # Migración segura para bases de datos creadas con ReidiMail 1.0.
        columns = {r[1] for r in c.execute("PRAGMA table_info(users)").fetchall()}
        for name, definition in (("birth_date", "TEXT NOT NULL DEFAULT ''"), ("phone", "TEXT NOT NULL DEFAULT ''"), ("avatar", "TEXT NOT NULL DEFAULT ''")):
            if name not in columns:
                c.execute(f"ALTER TABLE users ADD COLUMN {name} {definition}")
        row = c.execute("SELECT id FROM users WHERE email=?", (ADMIN_EMAIL,)).fetchone()
        if not row:
            c.execute("INSERT INTO users(email,display_name,password_hash,is_admin,created_at) VALUES(?,?,?,?,?)",
                      (ADMIN_EMAIL, "Reidi Studios Company", hash_password(ADMIN_PASSWORD), 1, int(time.time())))

def clean_email(value):
    value = (value or "").strip().lower()
    if not re.fullmatch(r"[a-z0-9._-]{3,32}@rsmail\.com", value):
        raise ValueError("Usa una dirección interna como usuario@rsmail.com (3–32 caracteres antes de @).")
    return value

def user_public(row):
    return {"id": row["id"], "email": row["email"], "name": row["display_name"], "admin": bool(row["is_admin"]),
            "birth_date": row["birth_date"] if "birth_date" in row.keys() else "",
            "phone": row["phone"] if "phone" in row.keys() else "",
            "avatar": row["avatar"] if "avatar" in row.keys() else ""}

class Handler(BaseHTTPRequestHandler):
    server_version = "ReidiMail/1.1"
    def log_message(self, fmt, *args):
        print("[ReidiMail]", fmt % args)

    def send_json(self, data, status=200, extra=None):
        raw = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        if extra:
            for k,v in extra.items(): self.send_header(k,v)
        self.end_headers()
        self.wfile.write(raw)

    def body_json(self):
        n = int(self.headers.get("Content-Length", "0"))
        if n > 1000000: raise ValueError("Solicitud demasiado grande.")
        return json.loads(self.rfile.read(n) or b"{}")

    def current_user(self, c):
        auth = self.headers.get("Authorization", "")
        token = auth[7:].strip() if auth.startswith("Bearer ") else ""
        if not token:
            cookie = SimpleCookie(self.headers.get("Cookie", ""))
            token = cookie["rs_session"].value if "rs_session" in cookie else ""
        if not token: return None
        row = c.execute("""SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id
                           WHERE s.token=? AND s.expires_at>?""", (token, int(time.time()))).fetchone()
        return row

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/" or path == "/index.html":
            data = (ROOT / "index.html").read_bytes()
            self.send_response(200); self.send_header("Content-Type","text/html; charset=utf-8")
            self.send_header("Content-Length",str(len(data))); self.end_headers(); self.wfile.write(data); return
        if path == "/app.js":
            data=(ROOT/"app.js").read_bytes()
            self.send_response(200); self.send_header("Content-Type","text/javascript; charset=utf-8")
            self.send_header("Content-Length",str(len(data))); self.end_headers(); self.wfile.write(data); return
        if path == "/style.css":
            data=(ROOT/"style.css").read_bytes()
            self.send_response(200); self.send_header("Content-Type","text/css; charset=utf-8")
            self.send_header("Content-Length",str(len(data))); self.end_headers(); self.wfile.write(data); return
        if path == "/manifest.webmanifest":
            data=(ROOT/"manifest.webmanifest").read_bytes()
            self.send_response(200); self.send_header("Content-Type","application/manifest+json")
            self.send_header("Content-Length",str(len(data))); self.end_headers(); self.wfile.write(data); return
        if path == "/config.js":
            data=(ROOT/"config.js").read_bytes()
            self.send_response(200); self.send_header("Content-Type","text/javascript; charset=utf-8")
            self.send_header("Content-Length",str(len(data))); self.end_headers(); self.wfile.write(data); return
        if path == "/icon.svg":
            data=(ROOT/"icon.svg").read_bytes()
            self.send_response(200); self.send_header("Content-Type","image/svg+xml")
            self.send_header("Content-Length",str(len(data))); self.end_headers(); self.wfile.write(data); return
        if path == "/sw.js":
            data=(ROOT/"sw.js").read_bytes()
            self.send_response(200); self.send_header("Content-Type","text/javascript; charset=utf-8")
            self.send_header("Service-Worker-Allowed", "/")
            self.send_header("Content-Length",str(len(data))); self.end_headers(); self.wfile.write(data); return
        if path == "/api/me":
            with connect() as c:
                u=self.current_user(c)
                return self.send_json({"user": user_public(u) if u else None})
        if path == "/api/users":
            with connect() as c:
                u=self.current_user(c)
                if not u: return self.send_json({"error":"Inicia sesión."},401)
                rows=c.execute("SELECT id,email,display_name FROM users WHERE id<>? ORDER BY email",(u["id"],)).fetchall()
                return self.send_json({"users":[{"id":r["id"],"email":r["email"],"name":r["display_name"]} for r in rows]})
        if path == "/api/messages":
            with connect() as c:
                u=self.current_user(c)
                if not u: return self.send_json({"error":"Inicia sesión."},401)
                rows=c.execute("""SELECT m.id,m.subject,m.body,m.created_at,m.is_read,m.is_broadcast,
                    s.email sender_email,s.display_name sender_name,r.email recipient_email
                    FROM messages m JOIN users s ON s.id=m.sender_id JOIN users r ON r.id=m.recipient_id
                    WHERE m.recipient_id=? ORDER BY m.created_at DESC LIMIT 300""",(u["id"],)).fetchall()
                return self.send_json({"messages":[dict(r) for r in rows]})
        if path == "/api/sent":
            with connect() as c:
                u=self.current_user(c)
                if not u: return self.send_json({"error":"Inicia sesión."},401)
                rows=c.execute("""SELECT m.id,m.subject,m.body,m.created_at,m.is_broadcast,
                    r.email recipient_email,r.display_name recipient_name
                    FROM messages m JOIN users r ON r.id=m.recipient_id
                    WHERE m.sender_id=? ORDER BY m.created_at DESC LIMIT 300""",(u["id"],)).fetchall()
                return self.send_json({"messages":[dict(r) for r in rows]})
        return self.send_json({"error":"No encontrado."},404)

    def do_POST(self):
        path=urlparse(self.path).path
        try:
            data=self.body_json()
            with connect() as c:
                if path == "/api/register":
                    email=clean_email(data.get("email"))
                    name=(data.get("name") or "").strip()[:60]
                    password=data.get("password") or ""
                    birth_date=(data.get("birth_date") or "").strip()
                    phone=(data.get("phone") or "").strip()[:32]
                    if birth_date and not re.fullmatch(r"(?:19[5-9][0-9]|20[0-9]{2})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])", birth_date):
                        return self.send_json({"error":"La fecha de nacimiento no es válida."},400)
                    if len(password)<10: return self.send_json({"error":"La contraseña debe tener al menos 10 caracteres."},400)
                    if not name: return self.send_json({"error":"Escribe tu nombre."},400)
                    try:
                        c.execute("INSERT INTO users(email,display_name,password_hash,created_at,birth_date,phone) VALUES(?,?,?,?,?,?)",
                                  (email,name,hash_password(password),int(time.time()),birth_date,phone))
                    except sqlite3.IntegrityError:
                        return self.send_json({"error":"Esa dirección ya está registrada."},409)
                    return self.send_json({"ok":True,"message":"Cuenta creada. Ya puedes iniciar sesión."},201)
                if path == "/api/login":
                    email=clean_email(data.get("email"))
                    row=c.execute("SELECT * FROM users WHERE email=?",(email,)).fetchone()
                    if not row or not verify_password(data.get("password") or "",row["password_hash"]):
                        return self.send_json({"error":"Correo o contraseña incorrectos."},401)
                    token=secrets.token_urlsafe(36)
                    c.execute("INSERT INTO sessions(token,user_id,expires_at) VALUES(?,?,?)",
                              (token,row["id"],int(time.time())+SESSION_SECONDS))
                    return self.send_json({"ok":True,"token":token,"user":user_public(row)},extra={"Set-Cookie":f"rs_session={token}; HttpOnly; SameSite=Lax; Path=/; Max-Age={SESSION_SECONDS}"})
                u=self.current_user(c)
                if not u: return self.send_json({"error":"Inicia sesión."},401)
                if path == "/api/profile":
                    fields=[]; values=[]
                    if "name" in data:
                        name=(data.get("name") or "").strip()[:60]
                        if not name: return self.send_json({"error":"El nombre no puede estar vacío."},400)
                        fields.append("display_name=?"); values.append(name)
                    if "birth_date" in data:
                        birth=(data.get("birth_date") or "").strip()
                        if birth and not re.fullmatch(r"(?:19[5-9][0-9]|20[0-9]{2})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12][0-9]|3[01])", birth):
                            return self.send_json({"error":"La fecha de nacimiento no es válida."},400)
                        fields.append("birth_date=?"); values.append(birth)
                    if "phone" in data:
                        phone=(data.get("phone") or "").strip()[:32]
                        fields.append("phone=?"); values.append(phone)
                    if "avatar" in data:
                        avatar=data.get("avatar") or ""
                        if avatar and (not isinstance(avatar,str) or not re.fullmatch(r"data:image/(png|jpeg);base64,[A-Za-z0-9+/=]+",avatar) or len(avatar)>2100000):
                            return self.send_json({"error":"La imagen debe ser PNG/JPEG y pesar menos de 1.5 MB."},400)
                        fields.append("avatar=?"); values.append(avatar)
                    if fields:
                        values.append(u["id"]); c.execute("UPDATE users SET "+", ".join(fields)+" WHERE id=?",values)
                    updated=c.execute("SELECT * FROM users WHERE id=?",(u["id"],)).fetchone()
                    return self.send_json({"ok":True,"user":user_public(updated)})
                if path == "/api/password":
                    current=data.get("current_password") or ""; new=data.get("new_password") or ""
                    if not verify_password(current,u["password_hash"]): return self.send_json({"error":"La contraseña actual es incorrecta."},400)
                    if len(new)<10: return self.send_json({"error":"La nueva contraseña debe tener al menos 10 caracteres."},400)
                    c.execute("UPDATE users SET password_hash=? WHERE id=?",(hash_password(new),u["id"]))
                    return self.send_json({"ok":True,"message":"Contraseña actualizada."})
                if path == "/api/logout":
                    auth=self.headers.get("Authorization", "")
                    bearer=auth[7:].strip() if auth.startswith("Bearer ") else ""
                    cookie=SimpleCookie(self.headers.get("Cookie",""))
                    session_token=bearer or (cookie["rs_session"].value if "rs_session" in cookie else "")
                    if session_token: c.execute("DELETE FROM sessions WHERE token=?",(session_token,))
                    return self.send_json({"ok":True},extra={"Set-Cookie":"rs_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0"})
                if path == "/api/send":
                    recipient=clean_email(data.get("to"))
                    subject=(data.get("subject") or "").strip()[:180]
                    body=(data.get("body") or "").strip()[:20000]
                    target=c.execute("SELECT id FROM users WHERE email=?",(recipient,)).fetchone()
                    if not target: return self.send_json({"error":"No existe esa cuenta ReidiMail."},404)
                    if not subject or not body: return self.send_json({"error":"El asunto y el mensaje son obligatorios."},400)
                    c.execute("INSERT INTO messages(sender_id,recipient_id,subject,body,created_at) VALUES(?,?,?,?,?)",
                              (u["id"],target["id"],subject,body,int(time.time())))
                    return self.send_json({"ok":True,"message":"Mensaje enviado dentro de ReidiMail."})
                if path == "/api/broadcast":
                    if not u["is_admin"] or u["email"] != ADMIN_EMAIL:
                        return self.send_json({"error":"No tienes permiso para enviar anuncios globales."},403)
                    subject=(data.get("subject") or "").strip()[:180]
                    body=(data.get("body") or "").strip()[:20000]
                    if not subject or not body: return self.send_json({"error":"El asunto y el mensaje son obligatorios."},400)
                    recipients=c.execute("SELECT id FROM users WHERE id<>?",(u["id"],)).fetchall()
                    now=int(time.time())
                    c.executemany("INSERT INTO messages(sender_id,recipient_id,subject,body,created_at,is_broadcast) VALUES(?,?,?,?,?,1)",
                                  [(u["id"],r["id"],subject,body,now) for r in recipients])
                    return self.send_json({"ok":True,"count":len(recipients),"message":f"Anuncio entregado a {len(recipients)} cuentas."})
                if path == "/api/read":
                    mid=int(data.get("id",0))
                    c.execute("UPDATE messages SET is_read=1 WHERE id=? AND recipient_id=?",(mid,u["id"]))
                    return self.send_json({"ok":True})
                if path == "/api/delete":
                    mid=int(data.get("id",0))
                    c.execute("DELETE FROM messages WHERE id=? AND (recipient_id=? OR sender_id=?)",(mid,u["id"],u["id"]))
                    if c.total_changes == 0: return self.send_json({"error":"No se encontró el mensaje."},404)
                    return self.send_json({"ok":True,"message":"Mensaje eliminado."})
            return self.send_json({"error":"No encontrado."},404)
        except ValueError as e:
            return self.send_json({"error":str(e)},400)
        except Exception as e:
            return self.send_json({"error":"Error interno. Revisa la consola del servidor."},500)

def main():
    init_db()
    print("="*54)
    print(" ReidiMail 1.1 - correo interno de Reidi Studios")
    print(f" Abre: http://localhost:{PORT}")
    print(f" Admin: {ADMIN_EMAIL}")
    print(" Cambia RSMAIL_ADMIN_PASSWORD antes de usarlo en red.")
    print("="*54)
    ThreadingHTTPServer((HOST,PORT),Handler).serve_forever()

if __name__ == "__main__":
    main()
