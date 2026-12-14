"use strict";

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const API_BASE = (window.RSMAIL_API_URL || "").replace(/\/$/, "");
const COLORS = [
  "#079aa7", "#e45b36", "#0b8f83", "#5c6bc0",
  "#8b55d9", "#d94f8a", "#d66b25", "#2676bd"
];

let me = null;
let token = localStorage.getItem("rs_active_token") || "";
let accounts = JSON.parse(localStorage.getItem("rs_accounts") || "[]");
let current = "inbox";
let activeMessage = null;
let selectedMessage = null;
let longPressTimer = null;
let longPressTriggered = false;

const translations = {
  es: {
    "Iniciar sesión": "Iniciar sesión",
    "Crear cuenta": "Crear cuenta",
    "Bienvenido de nuevo": "Bienvenido de nuevo",
    "Correo ReidiMail": "Correo ReidiMail",
    "Contraseña": "Contraseña",
    "Entrar": "Entrar",
    "Crea tu cuenta": "Crea tu cuenta",
    "Nombre de usuario": "Nombre de usuario",
    "Fecha de nacimiento": "Fecha de nacimiento",
    "Teléfono": "Teléfono",
    "Redactar": "Redactar",
    "Bandeja de entrada": "Bandeja de entrada",
    "Enviados": "Enviados",
    "Ajustes": "Ajustes",
    "Buscar en el correo electrónico…": "Buscar en el correo electrónico…",
    "Actualizar": "Actualizar",
    "Idioma": "Idioma",
    "Personalización": "Personalización",
    "General": "General",
    "Temas": "Temas",
    "Color de acento": "Color de acento",
    "Perfil": "Perfil",
    "Editar datos de cuenta": "Editar datos de cuenta",
    "Cerrar sesión": "Cerrar sesión",
    "Eliminar Cuenta": "Eliminar Cuenta",
    "Cambiar de cuenta": "Cambiar de cuenta",
    "Cambiar contraseña": "Cambiar contraseña",
    "Nuevo mensaje": "Nuevo mensaje",
    "Para": "Para",
    "Asunto": "Asunto",
    "Mensaje": "Mensaje",
    "Enviar mensaje": "Enviar mensaje",
    "Eliminar": "Eliminar",
    "Denunciar": "Denunciar",
    "Borrar Cuenta": "Borrar Cuenta",
    "Enviar a todos": "Enviar a todos",
    "Banear": "Banear",
    "Motivo": "Motivo",
    "Cuenta": "Cuenta",
    "Guardar cambios": "Guardar cambios",
    "No se encontraron mensajes": "No se encontraron mensajes",
    "Tu bandeja está vacía": "Tu bandeja está vacía",
    "Aún no has enviado mensajes": "Aún no has enviado mensajes"
  },

  en: {
    "Iniciar sesión": "Sign in",
    "Crear cuenta": "Create account",
    "Bienvenido de nuevo": "Welcome back",
    "Correo ReidiMail": "ReidiMail address",
    "Contraseña": "Password",
    "Entrar": "Sign in",
    "Crea tu cuenta": "Create your account",
    "Nombre de usuario": "Username",
    "Fecha de nacimiento": "Date of birth",
    "Teléfono": "Phone",
    "Redactar": "Compose",
    "Bandeja de entrada": "Inbox",
    "Enviados": "Sent",
    "Ajustes": "Settings",
    "Buscar en el correo electrónico…": "Search mail…",
    "Actualizar": "Refresh",
    "Idioma": "Language",
    "Personalización": "Personalization",
    "General": "General",
    "Temas": "Themes",
    "Color de acento": "Accent color",
    "Perfil": "Profile",
    "Editar datos de cuenta": "Edit account details",
    "Cerrar sesión": "Sign out",
    "Eliminar Cuenta": "Delete account",
    "Cambiar de cuenta": "Switch account",
    "Cambiar contraseña": "Change password",
    "Nuevo mensaje": "New message",
    "Para": "To",
    "Asunto": "Subject",
    "Mensaje": "Message",
    "Enviar mensaje": "Send message",
    "Eliminar": "Delete",
    "Denunciar": "Report",
    "Borrar Cuenta": "Delete account",
    "Enviar a todos": "Send to everyone",
    "Banear": "Ban account",
    "Motivo": "Reason",
    "Cuenta": "Account",
    "Guardar cambios": "Save changes",
    "No se encontraron mensajes": "No messages found",
    "Tu bandeja está vacía": "Your inbox is empty",
    "Aún no has enviado mensajes": "You haven't sent any messages"
  },

  fr: {
    "Iniciar sesión": "Se connecter",
    "Crear cuenta": "Créer un compte",
    "Bienvenido de nuevo": "Bon retour",
    "Correo ReidiMail": "Adresse ReidiMail",
    "Contraseña": "Mot de passe",
    "Entrar": "Connexion",
    "Crea tu cuenta": "Créez votre compte",
    "Nombre de usuario": "Nom d'utilisateur",
    "Fecha de nacimiento": "Date de naissance",
    "Teléfono": "Téléphone",
    "Redactar": "Rédiger",
    "Bandeja de entrada": "Boîte de réception",
    "Enviados": "Envoyés",
    "Ajustes": "Paramètres",
    "Buscar en el correo electrónico…": "Rechercher dans les e-mails…",
    "Actualizar": "Actualiser",
    "Idioma": "Langue",
    "Personalización": "Personnalisation",
    "General": "Général",
    "Temas": "Thèmes",
    "Color de acento": "Couleur principale",
    "Perfil": "Profil",
    "Editar datos de cuenta": "Modifier le compte",
    "Cerrar sesión": "Se déconnecter",
    "Eliminar Cuenta": "Supprimer le compte",
    "Cambiar de cuenta": "Changer de compte",
    "Cambiar contraseña": "Changer le mot de passe",
    "Nuevo mensaje": "Nouveau message",
    "Para": "À",
    "Asunto": "Objet",
    "Mensaje": "Message",
    "Enviar mensaje": "Envoyer",
    "Eliminar": "Supprimer",
    "Denunciar": "Signaler",
    "Borrar Cuenta": "Supprimer le compte",
    "Enviar a todos": "Envoyer à tous",
    "Banear": "Bannir",
    "Motivo": "Motif",
    "Cuenta": "Compte",
    "Guardar cambios": "Enregistrer",
    "No se encontraron mensajes": "Aucun message trouvé",
    "Tu bandeja está vacía": "Votre boîte est vide",
    "Aún no has enviado mensajes": "Vous n'avez pas envoyé de messages"
  },

  it: {
    "Iniciar sesión": "Accedi",
    "Crear cuenta": "Crea account",
    "Bienvenido de nuevo": "Bentornato",
    "Correo ReidiMail": "Indirizzo ReidiMail",
    "Contraseña": "Password",
    "Entrar": "Entra",
    "Crea tu cuenta": "Crea il tuo account",
    "Nombre de usuario": "Nome utente",
    "Fecha de nacimiento": "Data di nascita",
    "Teléfono": "Telefono",
    "Redactar": "Scrivi",
    "Bandeja de entrada": "Posta in arrivo",
    "Enviados": "Inviati",
    "Ajustes": "Impostazioni",
    "Buscar en el correo electrónico…": "Cerca nella posta…",
    "Actualizar": "Aggiorna",
    "Idioma": "Lingua",
    "Personalización": "Personalizzazione",
    "General": "Generale",
    "Temas": "Temi",
    "Color de acento": "Colore principale",
    "Perfil": "Profilo",
    "Editar datos de cuenta": "Modifica account",
    "Cerrar sesión": "Esci",
    "Eliminar Cuenta": "Elimina account",
    "Cambiar de cuenta": "Cambia account",
    "Cambiar contraseña": "Cambia password",
    "Nuevo mensaje": "Nuovo messaggio",
    "Para": "A",
    "Asunto": "Oggetto",
    "Mensaje": "Messaggio",
    "Enviar mensaje": "Invia messaggio",
    "Eliminar": "Elimina",
    "Denunciar": "Segnala",
    "Borrar Cuenta": "Elimina account",
    "Enviar a todos": "Invia a tutti",
    "Banear": "Blocca account",
    "Motivo": "Motivo",
    "Cuenta": "Account",
    "Guardar cambios": "Salva modifiche",
    "No se encontraron mensajes": "Nessun messaggio trovato",
    "Tu bandeja está vacía": "La tua casella è vuota",
    "Aún no has enviado mensajes": "Non hai ancora inviato messaggi"
  },

  pt: {
    "Iniciar sesión": "Iniciar sessão",
    "Crear cuenta": "Criar conta",
    "Bienvenido de nuevo": "Bem-vindo novamente",
    "Correo ReidiMail": "Endereço ReidiMail",
    "Contraseña": "Senha",
    "Entrar": "Entrar",
    "Crea tu cuenta": "Crie sua conta",
    "Nombre de usuario": "Nome de usuário",
    "Fecha de nacimiento": "Data de nascimento",
    "Teléfono": "Telefone",
    "Redactar": "Escrever",
    "Bandeja de entrada": "Caixa de entrada",
    "Enviados": "Enviados",
    "Ajustes": "Configurações",
    "Buscar en el correo electrónico…": "Pesquisar e-mails…",
    "Actualizar": "Atualizar",
    "Idioma": "Idioma",
    "Personalización": "Personalização",
    "General": "Geral",
    "Temas": "Temas",
    "Color de acento": "Cor de destaque",
    "Perfil": "Perfil",
    "Editar datos de cuenta": "Editar dados da conta",
    "Cerrar sesión": "Sair",
    "Eliminar Cuenta": "Excluir conta",
    "Cambiar de cuenta": "Trocar de conta",
    "Cambiar contraseña": "Alterar senha",
    "Nuevo mensaje": "Nova mensagem",
    "Para": "Para",
    "Asunto": "Assunto",
    "Mensaje": "Mensagem",
    "Enviar mensaje": "Enviar mensagem",
    "Eliminar": "Excluir",
    "Denunciar": "Denunciar",
    "Borrar Cuenta": "Excluir conta",
    "Enviar a todos": "Enviar para todos",
    "Banear": "Banir conta",
    "Motivo": "Motivo",
    "Cuenta": "Conta",
    "Guardar cambios": "Salvar alterações",
    "No se encontraron mensajes": "Nenhuma mensagem encontrada",
    "Tu bandeja está vacía": "Sua caixa está vazia",
    "Aún no has enviado mensajes": "Você ainda não enviou mensagens"
  },

  de: {
    "Iniciar sesión": "Anmelden",
    "Crear cuenta": "Konto erstellen",
    "Bienvenido de nuevo": "Willkommen zurück",
    "Correo ReidiMail": "ReidiMail-Adresse",
    "Contraseña": "Passwort",
    "Entrar": "Anmelden",
    "Crea tu cuenta": "Konto erstellen",
    "Nombre de usuario": "Benutzername",
    "Fecha de nacimiento": "Geburtsdatum",
    "Teléfono": "Telefon",
    "Redactar": "Verfassen",
    "Bandeja de entrada": "Posteingang",
    "Enviados": "Gesendet",
    "Ajustes": "Einstellungen",
    "Buscar en el correo electrónico…": "E-Mails durchsuchen…",
    "Actualizar": "Aktualisieren",
    "Idioma": "Sprache",
    "Personalización": "Personalisierung",
    "General": "Allgemein",
    "Temas": "Designs",
    "Color de acento": "Akzentfarbe",
    "Perfil": "Profil",
    "Editar datos de cuenta": "Kontodaten bearbeiten",
    "Cerrar sesión": "Abmelden",
    "Eliminar Cuenta": "Konto löschen",
    "Cambiar de cuenta": "Konto wechseln",
    "Cambiar contraseña": "Passwort ändern",
    "Nuevo mensaje": "Neue Nachricht",
    "Para": "An",
    "Asunto": "Betreff",
    "Mensaje": "Nachricht",
    "Enviar mensaje": "Nachricht senden",
    "Eliminar": "Löschen",
    "Denunciar": "Melden",
    "Borrar Cuenta": "Konto löschen",
    "Enviar a todos": "An alle senden",
    "Banear": "Konto sperren",
    "Motivo": "Grund",
    "Cuenta": "Konto",
    "Guardar cambios": "Änderungen speichern",
    "No se encontraron mensajes": "Keine Nachrichten gefunden",
    "Tu bandeja está vacía": "Dein Posteingang ist leer",
    "Aún no has enviado mensajes": "Du hast noch keine Nachrichten gesendet"
  },

  ja: {
    "Iniciar sesión": "ログイン",
    "Crear cuenta": "アカウントを作成",
    "Bienvenido de nuevo": "おかえりなさい",
    "Correo ReidiMail": "ReidiMailアドレス",
    "Contraseña": "パスワード",
    "Entrar": "ログイン",
    "Crea tu cuenta": "アカウントを作成",
    "Nombre de usuario": "ユーザー名",
    "Fecha de nacimiento": "生年月日",
    "Teléfono": "電話番号",
    "Redactar": "作成",
    "Bandeja de entrada": "受信トレイ",
    "Enviados": "送信済み",
    "Ajustes": "設定",
    "Buscar en el correo electrónico…": "メールを検索…",
    "Actualizar": "更新",
    "Idioma": "言語",
    "Personalización": "カスタマイズ",
    "General": "一般",
    "Temas": "テーマ",
    "Color de acento": "アクセントカラー",
    "Perfil": "プロフィール",
    "Editar datos de cuenta": "アカウント情報を編集",
    "Cerrar sesión": "ログアウト",
    "Eliminar Cuenta": "アカウントを削除",
    "Cambiar de cuenta": "アカウントを切り替え",
    "Cambiar contraseña": "パスワードを変更",
    "Nuevo mensaje": "新しいメッセージ",
    "Para": "宛先",
    "Asunto": "件名",
    "Mensaje": "メッセージ",
    "Enviar mensaje": "送信",
    "Eliminar": "削除",
    "Denunciar": "報告",
    "Borrar Cuenta": "アカウントを削除",
    "Enviar a todos": "全員に送信",
    "Banear": "アカウントを停止",
    "Motivo": "理由",
    "Cuenta": "アカウント",
    "Guardar cambios": "変更を保存",
    "No se encontraron mensajes": "メッセージが見つかりません",
    "Tu bandeja está vacía": "受信トレイは空です",
    "Aún no has enviado mensajes": "送信済みメッセージはありません"
  },

  zh: {
    "Iniciar sesión": "登录",
    "Crear cuenta": "创建账户",
    "Bienvenido de nuevo": "欢迎回来",
    "Correo ReidiMail": "ReidiMail 邮箱",
    "Contraseña": "密码",
    "Entrar": "登录",
    "Crea tu cuenta": "创建账户",
    "Nombre de usuario": "用户名",
    "Fecha de nacimiento": "出生日期",
    "Teléfono": "电话",
    "Redactar": "写邮件",
    "Bandeja de entrada": "收件箱",
    "Enviados": "已发送",
    "Ajustes": "设置",
    "Buscar en el correo electrónico…": "搜索邮件…",
    "Actualizar": "刷新",
    "Idioma": "语言",
    "Personalización": "个性化",
    "General": "常规",
    "Temas": "主题",
    "Color de acento": "强调色",
    "Perfil": "个人资料",
    "Editar datos de cuenta": "编辑账户信息",
    "Cerrar sesión": "退出登录",
    "Eliminar Cuenta": "删除账户",
    "Cambiar de cuenta": "切换账户",
    "Cambiar contraseña": "修改密码",
    "Nuevo mensaje": "新邮件",
    "Para": "收件人",
    "Asunto": "主题",
    "Mensaje": "邮件内容",
    "Enviar mensaje": "发送邮件",
    "Eliminar": "删除",
    "Denunciar": "举报",
    "Borrar Cuenta": "删除账户",
    "Enviar a todos": "发送给所有人",
    "Banear": "封禁账户",
    "Motivo": "原因",
    "Cuenta": "账户",
    "Guardar cambios": "保存更改",
    "No se encontraron mensajes": "没有找到邮件",
    "Tu bandeja está vacía": "收件箱为空",
    "Aún no has enviado mensajes": "尚未发送邮件"
  },

  ru: {
    "Iniciar sesión": "Войти",
    "Crear cuenta": "Создать аккаунт",
    "Bienvenido de nuevo": "С возвращением",
    "Correo ReidiMail": "Адрес ReidiMail",
    "Contraseña": "Пароль",
    "Entrar": "Войти",
    "Crea tu cuenta": "Создайте аккаунт",
    "Nombre de usuario": "Имя пользователя",
    "Fecha de nacimiento": "Дата рождения",
    "Teléfono": "Телефон",
    "Redactar": "Написать",
    "Bandeja de entrada": "Входящие",
    "Enviados": "Отправленные",
    "Ajustes": "Настройки",
    "Buscar en el correo electrónico…": "Поиск писем…",
    "Actualizar": "Обновить",
    "Idioma": "Язык",
    "Personalización": "Персонализация",
    "General": "Общие",
    "Temas": "Темы",
    "Color de acento": "Цвет акцента",
    "Perfil": "Профиль",
    "Editar datos de cuenta": "Изменить данные аккаунта",
    "Cerrar sesión": "Выйти",
    "Eliminar Cuenta": "Удалить аккаунт",
    "Cambiar de cuenta": "Сменить аккаунт",
    "Cambiar contraseña": "Изменить пароль",
    "Nuevo mensaje": "Новое сообщение",
    "Para": "Кому",
    "Asunto": "Тема",
    "Mensaje": "Сообщение",
    "Enviar mensaje": "Отправить",
    "Eliminar": "Удалить",
    "Denunciar": "Пожаловаться",
    "Borrar Cuenta": "Удалить аккаунт",
    "Enviar a todos": "Отправить всем",
    "Banear": "Заблокировать",
    "Motivo": "Причина",
    "Cuenta": "Аккаунт",
    "Guardar cambios": "Сохранить",
    "No se encontraron mensajes": "Сообщения не найдены",
    "Tu bandeja está vacía": "Входящие пусты",
    "Aún no has enviado mensajes": "Вы ещё не отправляли сообщений"
  },

  ar: {
    "Iniciar sesión": "تسجيل الدخول",
    "Crear cuenta": "إنشاء حساب",
    "Bienvenido de nuevo": "مرحبًا بعودتك",
    "Correo ReidiMail": "عنوان ReidiMail",
    "Contraseña": "كلمة المرور",
    "Entrar": "دخول",
    "Crea tu cuenta": "أنشئ حسابك",
    "Nombre de usuario": "اسم المستخدم",
    "Fecha de nacimiento": "تاريخ الميلاد",
    "Teléfono": "الهاتف",
    "Redactar": "إنشاء رسالة",
    "Bandeja de entrada": "الوارد",
    "Enviados": "المرسلة",
    "Ajustes": "الإعدادات",
    "Buscar en el correo electrónico…": "البحث في البريد…",
    "Actualizar": "تحديث",
    "Idioma": "اللغة",
    "Personalización": "التخصيص",
    "General": "عام",
    "Temas": "المظاهر",
    "Color de acento": "لون التمييز",
    "Perfil": "الملف الشخصي",
    "Editar datos de cuenta": "تعديل بيانات الحساب",
    "Cerrar sesión": "تسجيل الخروج",
    "Eliminar Cuenta": "حذف الحساب",
    "Cambiar de cuenta": "تبديل الحساب",
    "Cambiar contraseña": "تغيير كلمة المرور",
    "Nuevo mensaje": "رسالة جديدة",
    "Para": "إلى",
    "Asunto": "الموضوع",
    "Mensaje": "الرسالة",
    "Enviar mensaje": "إرسال الرسالة",
    "Eliminar": "حذف",
    "Denunciar": "إبلاغ",
    "Borrar Cuenta": "حذف الحساب",
    "Enviar a todos": "إرسال للجميع",
    "Banear": "حظر الحساب",
    "Motivo": "السبب",
    "Cuenta": "الحساب",
    "Guardar cambios": "حفظ التغييرات",
    "No se encontraron mensajes": "لم يتم العثور على رسائل",
    "Tu bandeja está vacía": "صندوق الوارد فارغ",
    "Aún no has enviado mensajes": "لم ترسل أي رسائل بعد"
  },

  hi: {
    "Iniciar sesión": "साइन इन करें",
    "Crear cuenta": "खाता बनाएँ",
    "Bienvenido de nuevo": "वापसी पर स्वागत है",
    "Correo ReidiMail": "ReidiMail पता",
    "Contraseña": "पासवर्ड",
    "Entrar": "प्रवेश करें",
    "Crea tu cuenta": "अपना खाता बनाएँ",
    "Nombre de usuario": "उपयोगकर्ता नाम",
    "Fecha de nacimiento": "जन्म तिथि",
    "Teléfono": "फ़ोन",
    "Redactar": "लिखें",
    "Bandeja de entrada": "इनबॉक्स",
    "Enviados": "भेजे गए",
    "Ajustes": "सेटिंग्स",
    "Buscar en el correo electrónico…": "ईमेल खोजें…",
    "Actualizar": "रीफ़्रेश करें",
    "Idioma": "भाषा",
    "Personalización": "निजीकरण",
    "General": "सामान्य",
    "Temas": "थीम",
    "Color de acento": "मुख्य रंग",
    "Perfil": "प्रोफ़ाइल",
    "Editar datos de cuenta": "खाता विवरण संपादित करें",
    "Cerrar sesión": "साइन आउट",
    "Eliminar Cuenta": "खाता हटाएँ",
    "Cambiar de cuenta": "खाता बदलें",
    "Cambiar contraseña": "पासवर्ड बदलें",
    "Nuevo mensaje": "नया संदेश",
    "Para": "प्रति",
    "Asunto": "विषय",
    "Mensaje": "संदेश",
    "Enviar mensaje": "संदेश भेजें",
    "Eliminar": "हटाएँ",
    "Denunciar": "रिपोर्ट करें",
    "Borrar Cuenta": "खाता हटाएँ",
    "Enviar a todos": "सभी को भेजें",
    "Banear": "खाता प्रतिबंधित करें",
    "Motivo": "कारण",
    "Cuenta": "खाता",
    "Guardar cambios": "परिवर्तन सहेजें",
    "No se encontraron mensajes": "कोई संदेश नहीं मिला",
    "Tu bandeja está vacía": "आपका इनबॉक्स खाली है",
    "Aún no has enviado mensajes": "आपने अभी तक संदेश नहीं भेजे हैं"
  },

  ko: {
    "Iniciar sesión": "로그인",
    "Crear cuenta": "계정 만들기",
    "Bienvenido de nuevo": "다시 오신 것을 환영합니다",
    "Correo ReidiMail": "ReidiMail 주소",
    "Contraseña": "비밀번호",
    "Entrar": "로그인",
    "Crea tu cuenta": "계정을 만드세요",
    "Nombre de usuario": "사용자 이름",
    "Fecha de nacimiento": "생년월일",
    "Teléfono": "전화번호",
    "Redactar": "작성",
    "Bandeja de entrada": "받은편지함",
    "Enviados": "보낸편지함",
    "Ajustes": "설정",
    "Buscar en el correo electrónico…": "메일 검색…",
    "Actualizar": "새로고침",
    "Idioma": "언어",
    "Personalización": "개인 설정",
    "General": "일반",
    "Temas": "테마",
    "Color de acento": "강조 색상",
    "Perfil": "프로필",
    "Editar datos de cuenta": "계정 정보 수정",
    "Cerrar sesión": "로그아웃",
    "Eliminar Cuenta": "계정 삭제",
    "Cambiar de cuenta": "계정 전환",
    "Cambiar contraseña": "비밀번호 변경",
    "Nuevo mensaje": "새 메시지",
    "Para": "받는 사람",
    "Asunto": "제목",
    "Mensaje": "메시지",
    "Enviar mensaje": "메시지 보내기",
    "Eliminar": "삭제",
    "Denunciar": "신고",
    "Borrar Cuenta": "계정 삭제",
    "Enviar a todos": "모두에게 보내기",
    "Banear": "계정 차단",
    "Motivo": "이유",
    "Cuenta": "계정",
    "Guardar cambios": "변경사항 저장",
    "No se encontraron mensajes": "메시지를 찾을 수 없습니다",
    "Tu bandeja está vacía": "받은편지함이 비어 있습니다",
    "Aún no has enviado mensajes": "아직 보낸 메시지가 없습니다"
  },

  nl: {
    "Iniciar sesión": "Inloggen",
    "Crear cuenta": "Account aanmaken",
    "Bienvenido de nuevo": "Welkom terug",
    "Correo ReidiMail": "ReidiMail-adres",
    "Contraseña": "Wachtwoord",
    "Entrar": "Inloggen",
    "Crea tu cuenta": "Maak je account",
    "Nombre de usuario": "Gebruikersnaam",
    "Fecha de nacimiento": "Geboortedatum",
    "Teléfono": "Telefoon",
    "Redactar": "Opstellen",
    "Bandeja de entrada": "Inbox",
    "Enviados": "Verzonden",
    "Ajustes": "Instellingen",
    "Buscar en el correo electrónico…": "E-mail zoeken…",
    "Actualizar": "Vernieuwen",
    "Idioma": "Taal",
    "Personalización": "Personalisatie",
    "General": "Algemeen",
    "Temas": "Thema's",
    "Color de acento": "Accentkleur",
    "Perfil": "Profiel",
    "Editar datos de cuenta": "Accountgegevens bewerken",
    "Cerrar sesión": "Uitloggen",
    "Eliminar Cuenta": "Account verwijderen",
    "Cambiar de cuenta": "Account wisselen",
    "Cambiar contraseña": "Wachtwoord wijzigen",
    "Nuevo mensaje": "Nieuw bericht",
    "Para": "Aan",
    "Asunto": "Onderwerp",
    "Mensaje": "Bericht",
    "Enviar mensaje": "Bericht verzenden",
    "Eliminar": "Verwijderen",
    "Denunciar": "Melden",
    "Borrar Cuenta": "Account verwijderen",
    "Enviar a todos": "Naar iedereen verzenden",
    "Banear": "Account blokkeren",
    "Motivo": "Reden",
    "Cuenta": "Account",
    "Guardar cambios": "Wijzigingen opslaan",
    "No se encontraron mensajes": "Geen berichten gevonden",
    "Tu bandeja está vacía": "Je inbox is leeg",
    "Aún no has enviado mensajes": "Je hebt nog geen berichten verzonden"
  },

  pl: {
    "Iniciar sesión": "Zaloguj się",
    "Crear cuenta": "Utwórz konto",
    "Bienvenido de nuevo": "Witamy ponownie",
    "Correo ReidiMail": "Adres ReidiMail",
    "Contraseña": "Hasło",
    "Entrar": "Zaloguj",
    "Crea tu cuenta": "Utwórz konto",
    "Nombre de usuario": "Nazwa użytkownika",
    "Fecha de nacimiento": "Data urodzenia",
    "Teléfono": "Telefon",
    "Redactar": "Napisz",
    "Bandeja de entrada": "Odebrane",
    "Enviados": "Wysłane",
    "Ajustes": "Ustawienia",
    "Buscar en el correo electrónico…": "Szukaj wiadomości…",
    "Actualizar": "Odśwież",
    "Idioma": "Język",
    "Personalización": "Personalizacja",
    "General": "Ogólne",
    "Temas": "Motywy",
    "Color de acento": "Kolor akcentu",
    "Perfil": "Profil",
    "Editar datos de cuenta": "Edytuj dane konta",
    "Cerrar sesión": "Wyloguj",
    "Eliminar Cuenta": "Usuń konto",
    "Cambiar de cuenta": "Zmień konto",
    "Cambiar contraseña": "Zmień hasło",
    "Nuevo mensaje": "Nowa wiadomość",
    "Para": "Do",
    "Asunto": "Temat",
    "Mensaje": "Wiadomość",
    "Enviar mensaje": "Wyślij wiadomość",
    "Eliminar": "Usuń",
    "Denunciar": "Zgłoś",
    "Borrar Cuenta": "Usuń konto",
    "Enviar a todos": "Wyślij do wszystkich",
    "Banear": "Zablokuj konto",
    "Motivo": "Powód",
    "Cuenta": "Konto",
    "Guardar cambios": "Zapisz zmiany",
    "No se encontraron mensajes": "Nie znaleziono wiadomości",
    "Tu bandeja está vacía": "Skrzynka odbiorcza jest pusta",
    "Aún no has enviado mensajes": "Nie wysłano jeszcze żadnych wiadomości"
  },

  tr: {
    "Iniciar sesión": "Giriş yap",
    "Crear cuenta": "Hesap oluştur",
    "Bienvenido de nuevo": "Tekrar hoş geldiniz",
    "Correo ReidiMail": "ReidiMail adresi",
    "Contraseña": "Şifre",
    "Entrar": "Giriş",
    "Crea tu cuenta": "Hesabını oluştur",
    "Nombre de usuario": "Kullanıcı adı",
    "Fecha de nacimiento": "Doğum tarihi",
    "Teléfono": "Telefon",
    "Redactar": "Oluştur",
    "Bandeja de entrada": "Gelen kutusu",
    "Enviados": "Gönderilenler",
    "Ajustes": "Ayarlar",
    "Buscar en el correo electrónico…": "E-postalarda ara…",
    "Actualizar": "Yenile",
    "Idioma": "Dil",
    "Personalización": "Kişiselleştirme",
    "General": "Genel",
    "Temas": "Temalar",
    "Color de acento": "Vurgu rengi",
    "Perfil": "Profil",
    "Editar datos de cuenta": "Hesap bilgilerini düzenle",
    "Cerrar sesión": "Çıkış yap",
    "Eliminar Cuenta": "Hesabı sil",
    "Cambiar de cuenta": "Hesap değiştir",
    "Cambiar contraseña": "Şifreyi değiştir",
    "Nuevo mensaje": "Yeni mesaj",
    "Para": "Kime",
    "Asunto": "Konu",
    "Mensaje": "Mesaj",
    "Enviar mensaje": "Mesaj gönder",
    "Eliminar": "Sil",
    "Denunciar": "Bildir",
    "Borrar Cuenta": "Hesabı sil",
    "Enviar a todos": "Herkese gönder",
    "Banear": "Hesabı yasakla",
    "Motivo": "Neden",
    "Cuenta": "Hesap",
    "Guardar cambios": "Değişiklikleri kaydet",
    "No se encontraron mensajes": "Mesaj bulunamadı",
    "Tu bandeja está vacía": "Gelen kutun boş",
    "Aún no has enviado mensajes": "Henüz mesaj göndermedin"
  },

  sv: {
    "Iniciar sesión": "Logga in",
    "Crear cuenta": "Skapa konto",
    "Bienvenido de nuevo": "Välkommen tillbaka",
    "Correo ReidiMail": "ReidiMail-adress",
    "Contraseña": "Lösenord",
    "Entrar": "Logga in",
    "Crea tu cuenta": "Skapa ditt konto",
    "Nombre de usuario": "Användarnamn",
    "Fecha de nacimiento": "Födelsedatum",
    "Teléfono": "Telefon",
    "Redactar": "Skriv",
    "Bandeja de entrada": "Inkorg",
    "Enviados": "Skickat",
    "Ajustes": "Inställningar",
    "Buscar en el correo electrónico…": "Sök i e-post…",
    "Actualizar": "Uppdatera",
    "Idioma": "Språk",
    "Personalización": "Anpassning",
    "General": "Allmänt",
    "Temas": "Teman",
    "Color de acento": "Accentfärg",
    "Perfil": "Profil",
    "Editar datos de cuenta": "Redigera kontouppgifter",
    "Cerrar sesión": "Logga ut",
    "Eliminar Cuenta": "Ta bort konto",
    "Cambiar de cuenta": "Byt konto",
    "Cambiar contraseña": "Ändra lösenord",
    "Nuevo mensaje": "Nytt meddelande",
    "Para": "Till",
    "Asunto": "Ämne",
    "Mensaje": "Meddelande",
    "Enviar mensaje": "Skicka meddelande",
    "Eliminar": "Ta bort",
    "Denunciar": "Rapportera",
    "Borrar Cuenta": "Ta bort konto",
    "Enviar a todos": "Skicka till alla",
    "Banear": "Blockera konto",
    "Motivo": "Orsak",
    "Cuenta": "Konto",
    "Guardar cambios": "Spara ändringar",
    "No se encontraron mensajes": "Inga meddelanden hittades",
    "Tu bandeja está vacía": "Din inkorg är tom",
    "Aún no has enviado mensajes": "Du har inte skickat några meddelanden"
  },

  uk: {
    "Iniciar sesión": "Увійти",
    "Crear cuenta": "Створити обліковий запис",
    "Bienvenido de nuevo": "З поверненням",
    "Correo ReidiMail": "Адреса ReidiMail",
    "Contraseña": "Пароль",
    "Entrar": "Увійти",
    "Crea tu cuenta": "Створіть обліковий запис",
    "Nombre de usuario": "Ім'я користувача",
    "Fecha de nacimiento": "Дата народження",
    "Teléfono": "Телефон",
    "Redactar": "Написати",
    "Bandeja de entrada": "Вхідні",
    "Enviados": "Надіслані",
    "Ajustes": "Налаштування",
    "Buscar en el correo electrónico…": "Пошук листів…",
    "Actualizar": "Оновити",
    "Idioma": "Мова",
    "Personalización": "Персоналізація",
    "General": "Загальні",
    "Temas": "Теми",
    "Color de acento": "Колір акценту",
    "Perfil": "Профіль",
    "Editar datos de cuenta": "Редагувати дані облікового запису",
    "Cerrar sesión": "Вийти",
    "Eliminar Cuenta": "Видалити обліковий запис",
    "Cambiar de cuenta": "Змінити обліковий запис",
    "Cambiar contraseña": "Змінити пароль",
    "Nuevo mensaje": "Нове повідомлення",
    "Para": "Кому",
    "Asunto": "Тема",
    "Mensaje": "Повідомлення",
    "Enviar mensaje": "Надіслати",
    "Eliminar": "Видалити",
    "Denunciar": "Поскаржитися",
    "Borrar Cuenta": "Видалити обліковий запис",
    "Enviar a todos": "Надіслати всім",
    "Banear": "Заблокувати обліковий запис",
    "Motivo": "Причина",
    "Cuenta": "Обліковий запис",
    "Guardar cambios": "Зберегти зміни",
    "No se encontraron mensajes": "Повідомлень не знайдено",
    "Tu bandeja está vacía": "Ваша скринька порожня",
    "Aún no has enviado mensajes": "Ви ще не надсилали повідомлень"
  }
};

function language() {
  let selected = localStorage.getItem("rs_language") || "system";

  if (selected === "system") {
    selected = (navigator.language || "es").split("-")[0];
  }

  return translations[selected] ? selected : "es";
}

function tr(value) {
  return translations[language()]?.[value] || value;
}

function applyLanguage() {
  const dictionary = translations[language()] || translations.es;

  document.documentElement.lang = language();
  document.documentElement.dir = language() === "ar" ? "rtl" : "ltr";

  $$("[data-i18n]").forEach(element => {
    const key = element.dataset.i18n;
    if (dictionary[key]) element.textContent = dictionary[key];
  });

  $$("[data-i18n-placeholder]").forEach(element => {
    const key = element.dataset.i18nPlaceholder;
    if (dictionary[key]) element.placeholder = dictionary[key];
  });

  $$("[data-i18n-aria]").forEach(element => {
    const key = element.dataset.i18nAria;
    if (dictionary[key]) element.setAttribute("aria-label", dictionary[key]);
  });

  $("#languageSelect").value = localStorage.getItem("rs_language") || "system";
}

function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    element.classList.remove("show");
  }, 3200);
}

async function api(path, data) {
  const headers = {};

  if (data !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = "Bearer " + token;
  }

  const response = await fetch(API_BASE + "/api/" + path, {
    method: data === undefined ? "GET" : "POST",
    headers,
    body: data === undefined ? undefined : JSON.stringify(data)
  });

  let result = {};

  try {
    result = await response.json();
  } catch {}

  if (!response.ok) {
    if (result.banned) {
      showBanned(result.error);
    }

    throw Error(result.error || "No se pudo completar la operación.");
  }

  return result;
}

function showBanned(message) {
  $("#bannedMessage").textContent = message;
  $("#bannedDialog").showModal();
}

function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function initials(name) {
  return (name || "R").trim().charAt(0).toUpperCase() || "R";
}

function colorFor(address) {
  let value = 0;

  for (const character of address || "") {
    value = (value * 31 + character.charCodeAt(0)) >>> 0;
  }

  return COLORS[value % COLORS.length];
}

function rememberAccount(user, newToken) {
  accounts = accounts.filter(account => account.email !== user.email);

  accounts.unshift({
    email: user.email,
    name: user.name,
    token: newToken,
    color: colorFor(user.email)
  });

  accounts = accounts.slice(0, 8);
  token = newToken;

  localStorage.setItem("rs_accounts", JSON.stringify(accounts));
  localStorage.setItem("rs_active_token", token);
}

function updateAccountName() {
  accounts = accounts.map(account =>
    account.email === me.email
      ? { ...account, name: me.name }
      : account
  );

  localStorage.setItem("rs_accounts", JSON.stringify(accounts));
}

function showAuth(tab = "login") {
  $("#auth").hidden = false;
  $("#app").hidden = true;
  $("#loginForm").hidden = tab !== "login";
  $("#registerForm").hidden = tab !== "register";

  $$(".tab").forEach(button => {
    button.classList.toggle("active", button.dataset.tab === tab);
  });
}

$$(".tab").forEach(button => {
  button.onclick = () => showAuth(button.dataset.tab);
});

function fillDateSelectors(prefix) {
  const year = $("#" + prefix + "Year");
  const month = $("#" + prefix + "Month");
  const day = $("#" + prefix + "Day");

  if (!year || !month || !day) return;

  const now = new Date();

  year.innerHTML =
    '<option value="">Año</option>' +
    Array.from(
      { length: now.getFullYear() - 1949 },
      (_, index) => `<option>${now.getFullYear() - index}</option>`
    ).join("");

  month.innerHTML =
    '<option value="">Mes</option>' +
    Array.from(
      { length: 12 },
      (_, index) =>
        `<option value="${index + 1}">${
          new Date(2000, index, 1).toLocaleString(language(), {
            month: "long"
          })
        }</option>`
    ).join("");

  function updateDays() {
    const selectedYear = Number(year.value) || 2000;
    const selectedMonth = Number(month.value) || 1;
    const numberOfDays = new Date(
      selectedYear,
      selectedMonth,
      0
    ).getDate();

    const previous = day.value;

    day.innerHTML =
      '<option value="">Día</option>' +
      Array.from(
        { length: numberOfDays },
        (_, index) => `<option>${index + 1}</option>`
      ).join("");

    if (Number(previous) <= numberOfDays) {
      day.value = previous;
    }
  }

  year.onchange = updateDays;
  month.onchange = updateDays;

  updateDays();
}

fillDateSelectors("birth");
fillDateSelectors("editBirth");

$("#loginForm").onsubmit = async event => {
  event.preventDefault();

  try {
    const result = await api("login", formData(event.target));

    rememberAccount(result.user, result.token);
    await boot();

  } catch (error) {
    if (!error.message.includes("Usted ha sido baneado")) {
      toast(error.message);
    }
  }
};

$("#registerForm").onsubmit = async event => {
  event.preventDefault();

  const fields = formData(event.target);
  const address = fields.username.toLowerCase() + "@rsmail.com";

  try {
    const result = await api("register", {
      name: fields.name,
      email: address,
      password: fields.password,
      birth_date:
        `${fields.birth_year}-${String(fields.birth_month).padStart(2, "0")}-${String(fields.birth_day).padStart(2, "0")}`,
      phone: fields.phone
        ? fields.phone_code + " " + fields.phone
        : ""
    });

    toast(result.message);
    showAuth("login");
    $("#loginForm [name=email]").value = address;
    event.target.reset();

  } catch (error) {
    toast(error.message);
  }
};

function nav(view) {
  current = view;

  ["inbox", "sent", "settings", "broadcast"].forEach(name => {
    const section = $("#" + name + "View");
    if (section) section.hidden = name !== view;
  });

  $$(".nav").forEach(button => {
    button.classList.toggle("active", button.dataset.view === view);
  });

  $$(".mobile-nav button").forEach(button => {
    button.classList.toggle("active", button.dataset.view === view);
  });

  $("#sidebar").classList.remove("open");

  if (view === "inbox") loadInbox();
  if (view === "sent") loadSent();
  if (view === "settings") renderAccounts();
}

$$(".nav, .mobile-nav button").forEach(button => {
  button.onclick = () => nav(button.dataset.view);
});

$("#menuToggle").onclick = () => {
  $("#sidebar").classList.toggle("open");
};

function openCompose() {
  $("#composeDialog").showModal();
}

$("#compose").onclick = openCompose;
$("#mobileCompose").onclick = openCompose;
$("#closeCompose").onclick = () => $("#composeDialog").close();

$("#sendForm").onsubmit = async event => {
  event.preventDefault();

  try {
    const result = await api("send", formData(event.target));

    $("#composeDialog").close();
    event.target.reset();

    toast(result.message);

    if (current === "sent") loadSent();
    else loadInbox();

  } catch (error) {
    toast(error.message);
  }
};

$("#broadcastForm").onsubmit = async event => {
  event.preventDefault();

  if (!confirm("¿Enviar este anuncio a todas las cuentas?")) return;

  try {
    const result = await api("broadcast", formData(event.target));

    event.target.reset();
    toast(result.message);

  } catch (error) {
    toast(error.message);
  }
};

$("#refresh").onclick = loadInbox;
$("#refreshSent").onclick = loadSent;

function date(timestamp) {
  return new Date(timestamp * 1000).toLocaleString(language(), {
    dateStyle: "short",
    timeStyle: "short"
  });
}

function avatarMarkup(url, name, address, className = "message-avatar") {
  if (url) {
    return `
      <div class="${className} has-photo"
           style="background-image:url('${safe(url)}')"
           aria-label="${safe(name)}"></div>
    `;
  }

  return `
    <div class="${className}"
         style="background:${colorFor(address)}">
      ${safe(initials(name))}
    </div>
  `;
}

function empty(icon, title, subtitle = "") {
  return `
    <div class="empty">
      <div class="empty-icon">${icon}</div>
      <h3>${safe(tr(title))}</h3>
      <p>${safe(subtitle)}</p>
    </div>
  `;
}

function filterMessages(messages) {
  const query = $("#searchInput").value.trim().toLowerCase();

  if (!query) return messages;

  return messages.filter(message =>
    [
      message.sender_name,
      message.sender_email,
      message.recipient_email,
      message.subject,
      message.body
    ].join(" ").toLowerCase().includes(query)
  );
}

function messageCard(message, sent = false) {
  const name = sent
    ? message.recipient_name || message.recipient_email
    : message.sender_name;

  const address = sent
    ? message.recipient_email
    : message.sender_email;

  const avatar = sent
    ? message.recipient_avatar
    : message.sender_avatar;

  return `
    <article class="message ${!sent && !message.is_read ? "unread" : ""}"
             data-id="${message.id}"
             data-sent="${sent}">
      <div class="message-person">
        ${avatarMarkup(avatar, name, address)}
        <div class="message-person-info">
          <div class="msg-sender">
            ${safe(sent ? "Para: " + name : name)}
            ${message.is_broadcast
              ? '<span class="tag">ANUNCIO</span>'
              : ""}
          </div>
          <div class="msg-address">${safe(address)}</div>
        </div>
      </div>

      <div class="msg-subject">${safe(message.subject)}</div>
      <time class="msg-date">${date(message.created_at)}</time>
    </article>
  `;
}

async function loadInbox() {
  try {
    const result = await api("messages");
    const messages = filterMessages(result.messages);

    $("#unread").textContent =
      result.messages.filter(message => !message.is_read).length || "";

    $("#messages").innerHTML = messages.length
      ? messages.map(message => messageCard(message)).join("")
      : empty(
          "✉",
          $("#searchInput").value
            ? "No se encontraron mensajes"
            : "Tu bandeja está vacía",
          "Cuando recibas mensajes aparecerán aquí."
        );

    bindMessageCards("#messages", result.messages, false);

  } catch (error) {
    toast(error.message);
  }
}

async function loadSent() {
  try {
    const result = await api("sent");
    const messages = filterMessages(result.messages);

    $("#sentMessages").innerHTML = messages.length
      ? messages.map(message => messageCard(message, true)).join("")
      : empty("➤", "Aún no has enviado mensajes");

    bindMessageCards("#sentMessages", result.messages, true);

  } catch (error) {
    toast(error.message);
  }
}

function bindMessageCards(selector, messages, sent) {
  $$(selector + " .message").forEach(element => {
    const message = messages.find(
      item => String(item.id) === element.dataset.id
    );

    if (!message) return;

    element.onclick = () => {
      if (longPressTriggered) {
        longPressTriggered = false;
        return;
      }

      if (selectedMessage) {
        selectedMessage = null;
        updateSelectionUI();
        return;
      }

      openMessage(message, sent);
    };

    element.oncontextmenu = event => {
      event.preventDefault();
      selectMessage(message, sent);
      openMessageMenu(event.clientX, event.clientY);
    };

    element.addEventListener("touchstart", () => {
      longPressTriggered = false;

      clearTimeout(longPressTimer);

      longPressTimer = setTimeout(() => {
        longPressTriggered = true;
        selectMessage(message, sent);
      }, 550);
    }, { passive: true });

    element.addEventListener("touchend", () => {
      clearTimeout(longPressTimer);
    });

    element.addEventListener("touchmove", () => {
      clearTimeout(longPressTimer);
    }, { passive: true });

    element.addEventListener("touchcancel", () => {
      clearTimeout(longPressTimer);
    });
  });
}

function selectMessage(message, sent) {
  selectedMessage = {
    ...message,
    sent
  };

  $$(".message").forEach(element => {
    element.classList.toggle(
      "selected",
      element.dataset.id === String(message.id)
    );
  });

  updateSelectionUI();
}

function updateSelectionUI() {
  const mobile = window.matchMedia("(max-width:760px)").matches;
  const avatarButton = $("#accountAvatar");
  const selectionButton = $("#mobileSelectionMenu");

  if (mobile && selectedMessage) {
    avatarButton.hidden = true;
    selectionButton.hidden = false;
  } else {
    avatarButton.hidden = false;
    selectionButton.hidden = true;
  }
}

window.addEventListener("resize", updateSelectionUI);

function openMessageMenu(x, y) {
  const menu = $("#messageContextMenu");

  menu.hidden = false;

  if (window.matchMedia("(max-width:760px)").matches) {
    menu.style.left = "auto";
    menu.style.right = "15px";
    menu.style.top = "auto";
    menu.style.bottom = "88px";
  } else {
    menu.style.left = Math.min(x, window.innerWidth - 190) + "px";
    menu.style.top = Math.min(y, window.innerHeight - 120) + "px";
    menu.style.right = "auto";
    menu.style.bottom = "auto";
  }
}

function closeMessageMenu() {
  $("#messageContextMenu").hidden = true;
}

document.addEventListener("click", event => {
  if (
    !event.target.closest("#messageContextMenu") &&
    !event.target.closest("#mobileSelectionMenu")
  ) {
    closeMessageMenu();
  }
});

$("#mobileSelectionMenu").onclick = () => {
  if (selectedMessage) {
    openMessageMenu(
      window.innerWidth - 170,
      window.innerHeight - 120
    );
  }
};

$("#contextDelete").onclick = async () => {
  closeMessageMenu();

  if (!selectedMessage) return;

  const message = selectedMessage;
  selectedMessage = null;
  updateSelectionUI();

  await deleteMessage(message);
};

$("#contextReport").onclick = () => {
  closeMessageMenu();

  if (!selectedMessage) return;

  const message = selectedMessage;
  const target = message.sent
    ? message.recipient_email
    : message.sender_email;

  if (!target) {
    toast("No se pudo identificar la cuenta denunciada.");
    return;
  }

  $("#reportEmail").value = target;
  $("#reportTarget").textContent = target;
  $("#reportReason").value = "";

  $("#reportDialog").showModal();
};

async function deleteMessage(message) {
  if (!message) return;

  if (!confirm("¿Eliminar este mensaje?")) return;

  try {
    await api("delete", {
      id: message.id
    });

    toast("Mensaje eliminado.");

    if (current === "sent") loadSent();
    else loadInbox();

  } catch (error) {
    toast(error.message);
  }
}

$("#reportForm").onsubmit = async event => {
  event.preventDefault();

  try {
    const result = await api("report", {
      email: $("#reportEmail").value,
      reason: $("#reportReason").value
    });

    $("#reportDialog").close();
    toast(result.message);

  } catch (error) {
    toast(error.message);
  }
};

$("#closeReport").onclick = () => $("#reportDialog").close();

async function openMessage(message, sent) {
  if (!message) return;

  activeMessage = {
    ...message,
    sent
  };

  if (!sent && !message.is_read) {
    try {
      await api("read", {
        id: message.id
      });

      message.is_read = 1;

    } catch {}
  }

  const name = sent
    ? message.recipient_name || message.recipient_email
    : message.sender_name;

  const address = sent
    ? message.recipient_email
    : message.sender_email;

  const avatar = sent
    ? message.recipient_avatar
    : message.sender_avatar;

  $("#messageSubject").textContent = message.subject;

  $("#messageDetail").innerHTML = `
    <div class="message-detail-person">
      ${avatarMarkup(avatar, name, address, "detail-avatar")}
      <div class="message-detail-meta">
        <b>${safe(name)}</b>
        <div>${safe(address)}</div>
        <div>${date(message.created_at)}</div>
      </div>
    </div>
    <div class="message-detail-body">${safe(message.body)}</div>
  `;

  $("#translationNote").textContent = "";
  $("#messageDialog").showModal();

  if (!sent) loadInbox();
}

$("#closeMessage").onclick = () => $("#messageDialog").close();

$("#translateMessage").onclick = () => {
  toast("La traducción de mensajes requiere un servicio de traducción externo.");
};

$("#searchInput").oninput = () => {
  const value = $("#searchInput").value;

  $("#clearSearch").hidden = !value;

  if (current === "inbox") loadInbox();
  if (current === "sent") loadSent();
};

$("#clearSearch").onclick = () => {
  $("#searchInput").value = "";
  $("#clearSearch").hidden = true;

  if (current === "inbox") loadInbox();
  if (current === "sent") loadSent();
};

function setAvatar(element) {
  if (!element || !me) return;

  element.textContent = me.avatar ? "" : initials(me.name);
  element.style.background = me.avatar
    ? `center / cover no-repeat url("${me.avatar}")`
    : colorFor(me.email);
}

function openProfile() {
  if (!me) return;

  $("#profileName").textContent = me.name;
  $("#profileEmail").textContent = me.email;
  $("#profileUsername").textContent = me.email.split("@")[0];
  $("#profileBirth").textContent = me.birth_date || "No indicada";
  $("#profilePhone").textContent = me.phone || "No indicado";

  const avatar = $("#profileAvatar");

  avatar.textContent = me.avatar ? "" : initials(me.name);
  avatar.style.background = me.avatar
    ? `center / cover no-repeat url("${me.avatar}")`
    : colorFor(me.email);

  $("#profileMenuOptions").hidden = true;
  $("#profileDialog").showModal();
}

$("#accountAvatar").onclick = openProfile;

$("#profileBack").onclick = () => {
  $("#profileDialog").close();
};

$("#profileMenu").onclick = () => {
  $("#profileMenuOptions").hidden =
    !$("#profileMenuOptions").hidden;
};

$("#profileLogout").onclick = logoutCurrent;

$("#deleteAccountOption").onclick = () => {
  $("#profileMenuOptions").hidden = true;
  $("#deleteAccountForm").reset();
  $("#profileDialog").close();
  $("#deleteAccountDialog").showModal();
};

$("#closeDeleteAccount").onclick = () => {
  $("#deleteAccountDialog").close();
};

$("#deleteAccountForm").onsubmit = async event => {
  event.preventDefault();

  try {
    await api("delete-account", {
      password: $("#deleteAccountPassword").value
    });

    accounts = accounts.filter(account => account.email !== me.email);

    localStorage.setItem("rs_accounts", JSON.stringify(accounts));
    localStorage.removeItem("rs_active_token");
    localStorage.removeItem("rs_active_email");

    token = "";
    me = null;

    $("#deleteAccountDialog").close();

    toast("Cuenta eliminada.");

    showAuth("login");

  } catch (error) {
    toast(error.message);
  }
};

$("#avatarFile").onchange = async event => {
  const file = event.target.files[0];

  if (!file) return;

  if (file.size > 1500000) {
    toast("La imagen debe pesar menos de 1.5 MB.");
    event.target.value = "";
    return;
  }

  if (!["image/png", "image/jpeg"].includes(file.type)) {
    toast("Solo se permiten imágenes PNG o JPEG.");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = async () => {
    try {
      const result = await api("profile", {
        avatar: reader.result
      });

      me = result.user;
      updateAccountName();
      setAvatar($("#accountAvatar"));
      openProfile();

      toast("Foto de perfil actualizada.");

    } catch (error) {
      toast(error.message);
    }
  };

  reader.readAsDataURL(file);
};

$("#editProfile").onclick = () => {
  $("#profileMenuOptions").hidden = true;

  const form = $("#profileForm");

  form.elements.namedItem("name").value = me.name;

  if (me.birth_date) {
    const [year, month, day] = me.birth_date.split("-");

    $("#editBirthYear").value = year;
    $("#editBirthMonth").value = String(Number(month));
    $("#editBirthMonth").dispatchEvent(new Event("change"));
    $("#editBirthDay").value = String(Number(day));
  }

  if (me.phone) {
    const match = me.phone.match(/^(\+\d+)\s*(.*)$/);

    if (match) {
      $("#editPhoneCode").value = match[1];
      form.phone.value = match[2];
    }
  }

  $("#editProfileDialog").showModal();
};

$("#closeEditProfile").onclick = () => {
  $("#editProfileDialog").close();
};

$("#profileForm").onsubmit = async event => {
  event.preventDefault();

  const fields = formData(event.target);

  try {
    const result = await api("profile", {
      name: fields.name,
      birth_date:
        `${fields.birth_year}-${String(fields.birth_month).padStart(2, "0")}-${String(fields.birth_day).padStart(2, "0")}`,
      phone: fields.phone
        ? fields.phone_code + " " + fields.phone
        : ""
    });

    me = result.user;
    updateAccountName();

    $("#editProfileDialog").close();
    openProfile();

    toast("Datos actualizados.");

  } catch (error) {
    toast(error.message);
  }
};

$("#changePassword").onclick = () => {
  $("#passwordDialog").showModal();
};

$("#closePassword").onclick = () => {
  $("#passwordDialog").close();
};

$("#passwordForm").onsubmit = async event => {
  event.preventDefault();

  const fields = formData(event.target);

  if (fields.new_password !== fields.repeat_password) {
    toast("Las nuevas contraseñas no coinciden.");
    return;
  }

  try {
    await api("password", {
      current_password: fields.current_password,
      new_password: fields.new_password
    });

    event.target.reset();
    $("#passwordDialog").close();

    toast("Contraseña actualizada. Inicia sesión de nuevo.");

  } catch (error) {
    toast(error.message);
  }
};

async function logoutCurrent() {
  if (!confirm("¿Seguro que quieres cerrar sesión en esta cuenta?")) {
    return;
  }

  try {
    await api("logout", {});
  } catch {}

  accounts = accounts.filter(account => account.email !== me.email);

  localStorage.setItem("rs_accounts", JSON.stringify(accounts));

  token = accounts[0]?.token || "";

  if (token) {
    localStorage.setItem("rs_active_token", token);
    await boot();
  } else {
    localStorage.removeItem("rs_active_token");
    me = null;
    showAuth("login");
  }

  $("#profileDialog").close();
  toast("Sesión cerrada.");
}

function renderAccounts() {
  const html = accounts.map(account => `
    <div class="account-row" data-email="${safe(account.email)}">
      <div class="avatar" style="background:${account.color || colorFor(account.email)}">
        ${safe(initials(account.name))}
      </div>
      <div>
        <b>${safe(account.name)}</b>
        <small>${safe(account.email)}</small>
      </div>
      ${account.email === me?.email
        ? '<span class="current-mark">✓</span>'
        : ""}
    </div>
  `).join("");

  $("#settingsAccounts").innerHTML =
    html || '<p class="hint">No hay otras cuentas añadidas.</p>';

  $("#accountSwitcher").innerHTML =
    html || '<p class="hint">No hay cuentas guardadas.</p>';

  $$(".account-row").forEach(element => {
    element.onclick = () => switchAccount(element.dataset.email);
  });
}

async function switchAccount(address) {
  const account = accounts.find(item => item.email === address);

  if (!account) return;

  token = account.token;

  localStorage.setItem("rs_active_token", token);
  localStorage.setItem("rs_active_email", address);

  $("#accountsDialog").close();

  await boot();
}

function openAccounts() {
  $("#profileDialog").close();
  renderAccounts();
  $("#accountsDialog").showModal();
}

$("#switchAccounts").onclick = openAccounts;

$("#closeAccounts").onclick = () => {
  $("#accountsDialog").close();
};

$("#accountAvatar").addEventListener("contextmenu", event => {
  event.preventDefault();
  openAccounts();
});

$("#addAccount").onclick = () => {
  token = "";

  localStorage.removeItem("rs_active_token");

  $("#accountsDialog").close();
  showAuth("login");
};

$("#addAccountSettings").onclick = () => {
  token = "";

  localStorage.removeItem("rs_active_token");

  showAuth("login");
};

$("#openProfileSettings").onclick = openProfile;
$("#openBroadcast").onclick = () => nav("broadcast");

$$(".setting-tab").forEach(button => {
  button.onclick = () => {
    $$(".setting-tab").forEach(item => {
      item.classList.toggle("active", item === button);
    });

    $("#generalSettings").hidden =
      button.dataset.settings !== "general";

    $("#personalizationSettings").hidden =
      button.dataset.settings !== "personalization";
  };
});

$("#languageSelect").value =
  localStorage.getItem("rs_language") || "system";

$("#languageSelect").onchange = event => {
  localStorage.setItem("rs_language", event.target.value);

  applyLanguage();

  fillDateSelectors("birth");
  fillDateSelectors("editBirth");

  toast("Idioma actualizado.");
};

function applyTheme(theme) {
  const actual = theme === "system"
    ? (
        matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
      )
    : theme;

  document.documentElement.dataset.theme = actual;

  $$('input[name="theme"]').forEach(input => {
    input.checked = input.value === theme;
  });

  localStorage.setItem("rs_theme", theme);
}

const savedTheme = localStorage.getItem("rs_theme") || "system";

applyTheme(savedTheme);

$$('input[name="theme"]').forEach(input => {
  input.onchange = () => applyTheme(input.value);
});

matchMedia("(prefers-color-scheme: dark)")
  .addEventListener?.("change", () => {
    if ((localStorage.getItem("rs_theme") || "system") === "system") {
      applyTheme("system");
    }
  });

function applyAccent(color) {
  document.documentElement.style.setProperty("--accent", color);

  $("#accentPreview").style.background = color;

  localStorage.setItem("rs_accent", color);
}

applyAccent(localStorage.getItem("rs_accent") || "#315eea");

$("#swatches").onclick = event => {
  const button = event.target.closest("button[data-color]");

  if (button) applyAccent(button.dataset.color);
};

$("#customColor").oninput = event => {
  applyAccent(event.target.value);
};

$("#banForm").onsubmit = async event => {
  event.preventDefault();

  if (!me?.admin) {
    toast("No tienes permiso para realizar esta acción.");
    return;
  }

  const fields = formData(event.target);

  if (!confirm("¿Confirmas que deseas banear esta cuenta?")) {
    return;
  }

  try {
    const result = await api("ban", {
      email: fields.email,
      reason: fields.reason
    });

    event.target.reset();
    toast(result.message);

  } catch (error) {
    toast(error.message);
  }
};

async function boot() {
  if (!token) {
    showAuth("login");
    return;
  }

  try {
    const result = await api("me");

    if (!result.user) {
      token = "";
      localStorage.removeItem("rs_active_token");
      showAuth("login");
      return;
    }

    me = result.user;

    rememberAccount(me, token);

    $("#auth").hidden = true;
    $("#app").hidden = false;

    setAvatar($("#accountAvatar"));

    $("#adminNav").hidden = !me.admin;
    $("#adminSettingsAction").hidden = !me.admin;

    $("#accountInfo").textContent =
      me.name + " · " + me.email;

    applyLanguage();
    updateSelectionUI();

    nav("inbox");

  } catch (error) {
    toast(error.message);
    showAuth("login");
  }
}

applyLanguage();
boot();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}