const ADMIN_EMAIL = "reidistudios@rsmail.com";
const SESSION_TTL = 7 * 24 * 60 * 60;
const ALLOWED_ORIGINS = new Set([
  "https://reidistudiosdev.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000"
]);
const encoder = new TextEncoder();

function json(data, status = 200, origin = "") {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Vary": "Origin"
  };

  if (ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type";
    headers["Access-Control-Max-Age"] = "86400";
  }

  return new Response(JSON.stringify(data), { status, headers });
}

async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest), byte =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

async function hashPassword(password, existingSalt) {
  const salt = existingSalt
    ? Uint8Array.from(existingSalt.match(/.{2}/g), pair => parseInt(pair, 16))
    : crypto.getRandomValues(new Uint8Array(16));

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    key,
    256
  );

  const digest = Array.from(new Uint8Array(bits), byte =>
    byte.toString(16).padStart(2, "0")
  ).join("");

  const saltHex = Array.from(salt, byte =>
    byte.toString(16).padStart(2, "0")
  ).join("");

  return `${saltHex}$${digest}`;
}

async function verifyPassword(password, encoded) {
  try {
    const [salt, expected] = encoded.split("$");
    if (!salt || !expected) return false;

    const actual = (await hashPassword(password, salt)).split("$")[1];
    if (actual.length !== expected.length) return false;

    let difference = 0;
    for (let index = 0; index < actual.length; index++) {
      difference |= actual.charCodeAt(index) ^ expected.charCodeAt(index);
    }
    return difference === 0;
  } catch {
    return false;
  }
}

function normalizeEmail(value) {
  const address = String(value || "").trim().toLowerCase();

  if (!/^[a-z0-9._-]{3,32}@rsmail\.com$/.test(address)) {
    throw new Error(
      "Usa una dirección interna como usuario@rsmail.com (3–32 caracteres antes de @)."
    );
  }

  return address;
}

function validBirthDate(value) {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return year >= 1950 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.display_name,
    admin: !!user.is_admin,
    birth_date: user.birth_date || "",
    phone: user.phone || "",
    avatar: user.avatar || ""
  };
}

async function authenticate(request, env) {
  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : "";

  if (!token) return null;

  return env.DB.prepare(`
    SELECT users.*
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token = ? AND sessions.expires_at > ?
  `).bind(await sha256(token), Math.floor(Date.now() / 1000)).first();
}

async function readJson(request) {
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > 2300000) {
    throw new Error("Solicitud demasiado grande.");
  }

  const raw = await request.text();
  if (encoder.encode(raw).byteLength > 2300000) {
    throw new Error("Solicitud demasiado grande.");
  }

  let value;
  try {
    value = raw ? JSON.parse(raw) : {};
  } catch {
    const error = new Error("El cuerpo de la solicitud no es JSON válido.");
    error.name = "InvalidJson";
    throw error;
  }

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    const error = new Error("El cuerpo de la solicitud debe ser un objeto JSON.");
    error.name = "InvalidJson";
    throw error;
  }

  return value;
}

function isAdmin(user) {
  return !!user && !!user.is_admin && user.email === ADMIN_EMAIL;
}

async function ensureAdmin(env) {
  if (!env.RSMAIL_ADMIN_PASSWORD) return;

  const current = await env.DB.prepare(
    "SELECT id FROM users WHERE email = ?"
  ).bind(ADMIN_EMAIL).first();

  if (!current) {
    await env.DB.prepare(`
      INSERT OR IGNORE INTO users
      (email, display_name, password_hash, is_admin, created_at, birth_date, phone, avatar)
      VALUES (?, ?, ?, 1, ?, '', '', '')
    `).bind(
      ADMIN_EMAIL,
      "Reidi Studios Company",
      await hashPassword(env.RSMAIL_ADMIN_PASSWORD),
      Math.floor(Date.now() / 1000)
    ).run();
  } else {
    await env.DB.prepare(
      "UPDATE users SET is_admin = 1 WHERE email = ?"
    ).bind(ADMIN_EMAIL).run();
  }
}

async function deleteUser(env, userId) {
  await env.DB.prepare(
    "DELETE FROM messages WHERE sender_id = ? OR recipient_id = ?"
  ).bind(userId, userId).run();

  await env.DB.prepare(
    "DELETE FROM sessions WHERE user_id = ?"
  ).bind(userId).run();

  await env.DB.prepare(
    "DELETE FROM users WHERE id = ?"
  ).bind(userId).run();
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      if (!ALLOWED_ORIGINS.has(origin)) {
        return new Response(null, { status: 403 });
      }

      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Authorization, Content-Type",
          "Access-Control-Max-Age": "86400",
          "Vary": "Origin"
        }
      });
    }

    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return json({ error: "Origen no permitido." }, 403);
    }

    if (path === "/health" && request.method === "GET") {
      return json({ ok: true, service: "ReidiMail API", version: "1.3" }, 200, origin);
    }

    if (!path.startsWith("/api/")) {
      return json({ error: "No encontrado." }, 404, origin);
    }

    try {
      await ensureAdmin(env);
      const route = path.slice("/api/".length);

      if (request.method === "GET" && route === "me") {
        const user = await authenticate(request, env);
        return json({ user: user ? publicUser(user) : null }, 200, origin);
      }

      if (
        request.method === "GET" &&
        ["messages", "sent", "users"].includes(route)
      ) {
        const user = await authenticate(request, env);
        if (!user) return json({ error: "Inicia sesión." }, 401, origin);

        if (route === "users") {
          const result = await env.DB.prepare(`
            SELECT id, email, display_name
            FROM users
            WHERE id <> ?
            ORDER BY email
          `).bind(user.id).all();

          return json({
            users: result.results.map(item => ({
              id: item.id,
              email: item.email,
              name: item.display_name
            }))
          }, 200, origin);
        }

        const sql = route === "messages"
          ? `
            SELECT
              m.id, m.subject, m.body, m.created_at, m.is_read, m.is_broadcast,
              s.email AS sender_email, s.display_name AS sender_name, s.avatar AS sender_avatar,
              r.email AS recipient_email, r.display_name AS recipient_name, r.avatar AS recipient_avatar
            FROM messages m
            JOIN users s ON s.id = m.sender_id
            JOIN users r ON r.id = m.recipient_id
            WHERE m.recipient_id = ?
            ORDER BY m.created_at DESC
            LIMIT 300
          `
          : `
            SELECT
              m.id, m.subject, m.body, m.created_at, m.is_broadcast,
              s.email AS sender_email, s.display_name AS sender_name, s.avatar AS sender_avatar,
              r.email AS recipient_email, r.display_name AS recipient_name, r.avatar AS recipient_avatar
            FROM messages m
            JOIN users s ON s.id = m.sender_id
            JOIN users r ON r.id = m.recipient_id
            WHERE m.sender_id = ?
            ORDER BY m.created_at DESC
            LIMIT 300
          `;

        const result = await env.DB.prepare(sql).bind(user.id).all();
        return json({ messages: result.results }, 200, origin);
      }

      if (request.method !== "POST") {
        return json({ error: "Método no permitido." }, 405, origin);
      }

      const data = await readJson(request);

      if (route === "register") {
        const email = normalizeEmail(data.email);
        const name = String(data.name || "").trim().slice(0, 60);
        const password = String(data.password || "");
        const birthDate = String(data.birth_date || "");
        const phone = String(data.phone || "").slice(0, 32);

        if (email === ADMIN_EMAIL) {
          return json({ error: "Esta dirección está reservada para administración." }, 403, origin);
        }
        if (!name) return json({ error: "Escribe tu nombre." }, 400, origin);
        if (password.length < 10) {
          return json({ error: "La contraseña debe tener al menos 10 caracteres." }, 400, origin);
        }
        if (!validBirthDate(birthDate)) {
          return json({ error: "La fecha de nacimiento no es válida." }, 400, origin);
        }

        try {
          await env.DB.prepare(`
            INSERT INTO users
            (email, display_name, password_hash, created_at, birth_date, phone)
            VALUES (?, ?, ?, ?, ?, ?)
          `).bind(
            email,
            name,
            await hashPassword(password),
            Math.floor(Date.now() / 1000),
            birthDate,
            phone
          ).run();
        } catch (error) {
          if (String(error).toLowerCase().includes("unique")) {
            return json({ error: "Esa dirección ya está registrada." }, 409, origin);
          }
          throw error;
        }

        await env.DB.prepare("DELETE FROM bans WHERE email = ?").bind(email).run();
        return json({ ok: true, message: "Cuenta creada. Ya puedes iniciar sesión." }, 201, origin);
      }

      if (route === "login") {
        const email = normalizeEmail(data.email);
        const ban = await env.DB.prepare(
          "SELECT reason FROM bans WHERE email = ?"
        ).bind(email).first();

        if (ban) {
          return json({
            banned: true,
            error: "Usted ha sido baneado, razón:\n" + ban.reason
          }, 403, origin);
        }

        const user = await env.DB.prepare(
          "SELECT * FROM users WHERE email = ?"
        ).bind(email).first();

        if (!user || !await verifyPassword(String(data.password || ""), user.password_hash)) {
          return json({ error: "Correo o contraseña incorrectos." }, 401, origin);
        }

        const token = Array.from(
          crypto.getRandomValues(new Uint8Array(36)),
          byte => byte.toString(16).padStart(2, "0")
        ).join("");

        await env.DB.prepare(`
          INSERT INTO sessions (token, user_id, expires_at)
          VALUES (?, ?, ?)
        `).bind(
          await sha256(token),
          user.id,
          Math.floor(Date.now() / 1000) + SESSION_TTL
        ).run();

        return json({ ok: true, token, user: publicUser(user) }, 200, origin);
      }

      const user = await authenticate(request, env);
      if (!user) return json({ error: "Inicia sesión." }, 401, origin);

      if (route === "profile") {
        const fields = [];
        const values = [];

        if ("name" in data) {
          const name = String(data.name || "").trim().slice(0, 60);
          if (!name) return json({ error: "El nombre no puede estar vacío." }, 400, origin);
          fields.push("display_name = ?");
          values.push(name);
        }

        if ("birth_date" in data) {
          const birthDate = String(data.birth_date || "");
          if (!validBirthDate(birthDate)) {
            return json({ error: "La fecha de nacimiento no es válida." }, 400, origin);
          }
          fields.push("birth_date = ?");
          values.push(birthDate);
        }

        if ("phone" in data) {
          fields.push("phone = ?");
          values.push(String(data.phone || "").slice(0, 32));
        }

        if ("avatar" in data) {
          const avatar = data.avatar || "";
          if (
            avatar &&
            (
              typeof avatar !== "string" ||
              !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(avatar) ||
              avatar.length > 2100000
            )
          ) {
            return json({ error: "La imagen debe ser PNG/JPEG y pesar menos de 1.5 MB." }, 400, origin);
          }
          fields.push("avatar = ?");
          values.push(avatar);
        }

        if (fields.length) {
          values.push(user.id);
          await env.DB.prepare(
            `UPDATE users SET ${fields.join(", ")} WHERE id = ?`
          ).bind(...values).run();
        }

        const updated = await env.DB.prepare(
          "SELECT * FROM users WHERE id = ?"
        ).bind(user.id).first();

        return json({ ok: true, user: publicUser(updated) }, 200, origin);
      }

      if (route === "password") {
        if (!await verifyPassword(String(data.current_password || ""), user.password_hash)) {
          return json({ error: "La contraseña actual es incorrecta." }, 400, origin);
        }

        const nextPassword = String(data.new_password || "");
        if (nextPassword.length < 10) {
          return json({ error: "La nueva contraseña debe tener al menos 10 caracteres." }, 400, origin);
        }

        await env.DB.prepare(
          "UPDATE users SET password_hash = ? WHERE id = ?"
        ).bind(await hashPassword(nextPassword), user.id).run();

        await env.DB.prepare(
          "DELETE FROM sessions WHERE user_id = ?"
        ).bind(user.id).run();

        return json({
          ok: true,
          message: "Contraseña actualizada. Inicia sesión de nuevo."
        }, 200, origin);
      }

      if (route === "logout") {
        const authorization = request.headers.get("Authorization") || "";
        const token = authorization.startsWith("Bearer ")
          ? authorization.slice(7).trim()
          : "";

        if (token) {
          await env.DB.prepare(
            "DELETE FROM sessions WHERE token = ?"
          ).bind(await sha256(token)).run();
        }

        return json({ ok: true }, 200, origin);
      }

      if (route === "send") {
        const recipient = normalizeEmail(data.to);
        const subject = String(data.subject || "").trim().slice(0, 180);
        const messageBody = String(data.body || "").trim().slice(0, 20000);

        if (!subject || !messageBody) {
          return json({ error: "El asunto y el mensaje son obligatorios." }, 400, origin);
        }

        const target = await env.DB.prepare(
          "SELECT id FROM users WHERE email = ?"
        ).bind(recipient).first();

        if (!target) {
          return json({ error: "No existe esa cuenta ReidiMail." }, 404, origin);
        }

        await env.DB.prepare(`
          INSERT INTO messages (sender_id, recipient_id, subject, body, created_at)
          VALUES (?, ?, ?, ?, ?)
        `).bind(
          user.id,
          target.id,
          subject,
          messageBody,
          Math.floor(Date.now() / 1000)
        ).run();

        return json({
          ok: true,
          message: "Mensaje enviado dentro de ReidiMail."
        }, 200, origin);
      }

      if (route === "report") {
        const targetEmail = normalizeEmail(data.email);
        const reason = String(data.reason || "").trim().slice(0, 5000);

        if (!reason) return json({ error: "Escribe el motivo de la denuncia." }, 400, origin);
        if (targetEmail === user.email) {
          return json({ error: "No puedes denunciar tu propia cuenta." }, 400, origin);
        }

        const target = await env.DB.prepare(
          "SELECT id FROM users WHERE email = ?"
        ).bind(targetEmail).first();

        if (!target) {
          return json({ error: "La cuenta denunciada ya no existe." }, 404, origin);
        }

        const adminUser = await env.DB.prepare(
          "SELECT id FROM users WHERE email = ? AND is_admin = 1"
        ).bind(ADMIN_EMAIL).first();

        if (!adminUser) {
          return json({ error: "No se encontró la cuenta administrativa." }, 503, origin);
        }

        await env.DB.prepare(`
          INSERT INTO messages (sender_id, recipient_id, subject, body, created_at)
          VALUES (?, ?, ?, ?, ?)
        `).bind(
          user.id,
          adminUser.id,
          "Denuncia a " + targetEmail,
          "Cuenta denunciada: " + targetEmail + "\n\nMotivo:\n" + reason,
          Math.floor(Date.now() / 1000)
        ).run();

        return json({ ok: true, message: "Denuncia enviada a administración." }, 200, origin);
      }

      if (route === "ban") {
        if (!isAdmin(user)) {
          return json({ error: "No tienes permiso para realizar esta acción." }, 403, origin);
        }

        const targetEmail = normalizeEmail(data.email);
        const reason = String(data.reason || "").trim().slice(0, 2000);

        if (!reason) return json({ error: "Escribe el motivo del baneo." }, 400, origin);
        if (targetEmail === ADMIN_EMAIL) {
          return json({ error: "No puedes banear la cuenta administrativa." }, 403, origin);
        }

        const target = await env.DB.prepare(
          "SELECT id, is_admin FROM users WHERE email = ?"
        ).bind(targetEmail).first();

        if (!target) return json({ error: "No existe esa cuenta." }, 404, origin);
        if (target.is_admin) {
          return json({ error: "No puedes banear otra cuenta administrativa." }, 403, origin);
        }

        await env.DB.prepare(`
          INSERT OR REPLACE INTO bans (email, reason, created_at)
          VALUES (?, ?, ?)
        `).bind(targetEmail, reason, Math.floor(Date.now() / 1000)).run();

        await deleteUser(env, target.id);

        return json({
          ok: true,
          message: "Cuenta baneada y sus datos eliminados."
        }, 200, origin);
      }

      if (route === "delete-account") {
        if (isAdmin(user)) {
          return json({ error: "La cuenta administrativa no se puede eliminar." }, 403, origin);
        }

        if (!await verifyPassword(String(data.password || ""), user.password_hash)) {
          return json({ error: "La contraseña es incorrecta." }, 400, origin);
        }

        await deleteUser(env, user.id);
        return json({ ok: true, message: "Cuenta eliminada." }, 200, origin);
      }

      if (route === "broadcast") {
        if (!isAdmin(user)) {
          return json({ error: "No tienes permiso para enviar anuncios globales." }, 403, origin);
        }

        const subject = String(data.subject || "").trim().slice(0, 180);
        const messageBody = String(data.body || "").trim().slice(0, 20000);

        if (!subject || !messageBody) {
          return json({ error: "El asunto y el mensaje son obligatorios." }, 400, origin);
        }

        const recipients = await env.DB.prepare(
          "SELECT id FROM users WHERE id <> ?"
        ).bind(user.id).all();

        const now = Math.floor(Date.now() / 1000);

        for (const recipient of recipients.results) {
          await env.DB.prepare(`
            INSERT INTO messages
            (sender_id, recipient_id, subject, body, created_at, is_broadcast)
            VALUES (?, ?, ?, ?, ?, 1)
          `).bind(
            user.id,
            recipient.id,
            subject,
            messageBody,
            now
          ).run();
        }

        return json({
          ok: true,
          count: recipients.results.length,
          message: `Anuncio entregado a ${recipients.results.length} cuentas.`
        }, 200, origin);
      }

      if (route === "read") {
        await env.DB.prepare(
          "UPDATE messages SET is_read = 1 WHERE id = ? AND recipient_id = ?"
        ).bind(Number(data.id || 0), user.id).run();

        return json({ ok: true }, 200, origin);
      }

      if (route === "delete") {
        const result = await env.DB.prepare(`
          DELETE FROM messages
          WHERE id = ? AND (recipient_id = ? OR sender_id = ?)
        `).bind(Number(data.id || 0), user.id, user.id).run();

        if (!result.meta.changes) {
          return json({ error: "No se encontró el mensaje." }, 404, origin);
        }

        return json({ ok: true, message: "Mensaje eliminado." }, 200, origin);
      }

      return json({ error: "No encontrado." }, 404, origin);
    } catch (error) {
      console.error("ReidiMail API error", path, String(error));

      if (
        error?.name === "SyntaxError" ||
        error?.name === "InvalidJson"
      ) {
        return json({ error: error.message }, 400, origin);
      }

      if (/dirección interna|solicitud demasiado grande/i.test(String(error))) {
        return json({ error: String(error) }, 400, origin);
      }

      return json({ error: "Error interno del servidor." }, 500, origin);
    }
  }
};
