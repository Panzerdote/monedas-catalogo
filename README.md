# 🪙 Catálogo de Monedas - Deploy Listo

Catálogo profesional para gestionar monedas repetidas con Supabase + Vercel.

## ✨ Características

- **Catálogo público**: Grid responsive, búsqueda, filtros por estado/país/año
- **Modo admin**: Login mágico (email) → CRUD completo + subida de imágenes (drag & drop, máx 5 × 5MB)
- **Panel admin**: Importar CSV, Exportar JSON/CSV, Backup/Restaurar, Ajustes, Usuarios
- **Imágenes en Supabase Storage** (CDN global, URLs públicas)
- **RLS seguro**: Lectura pública, escritura solo autenticados
- **Modo oscuro automático**, PWA-ready, accesible

---

## 🚀 Deploy en 5 minutos

### 1. Supabase (una vez)
1. Crea proyecto en [supabase.com](https://supabase.com) → gratis
2. **SQL Editor** → pega `supabase/schema.sql` → **Run**
3. **Settings → API** → copia **Project URL** y **anon public key**

### 2. Vercel (deploy automático)
```bash
# Sube a GitHub
git init && git add . && git commit -m "init"
# Crea repo en github.com y pushea

# En vercel.com → Add New Project → Importa tu repo
# Environment Variables (Settings → Env Vars):
VITE_SUPABASE_URL = https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
# Deploy → ¡Listo!
```

### 3. Primera vez
1. Entra a tu URL de Vercel
2. Click en el hero (zona central) → introduce tu email
3. Revisa email → click enlace mágico → **ya eres admin**
4. Verás barra dorada + botón "⚙️ Admin" + "Añadir moneda"

---

## 🛠 Desarrollo Local

```bash
npm install
cp .env.example .env.local
# Edita .env.local con tus claves REALES de Supabase
npm run dev
# http://localhost:5173
```

---

## 📁 Estructura

```
monedas-catalogo/
├── index.html
├── package.json
├── vite.config.js
├── vercel.json
├── .env.example
├── .gitignore
├── public/favicon.svg
├── src/
│   ├── main.js           # App entry
│   ├── style.css         # Estilos completos
│   ├── supabaseClient.js # Cliente con env vars
│   ├── auth.js           # Login/logout (magic link)
│   ├── coins.js          # CRUD + Storage
│   ├── utils/
│   │   ├── constants.js  # Enums, límites
│   │   └── helpers.js    # fmt, debounce, validate
│   └── ui/
│       ├── render.js     # Grid, cards, modals
│       ├── toast.js      # Notificaciones
│       └── adminPanel.js # Import/Export/Backup/Settings
└── supabase/
    └── schema.sql        # Ejecutar en Supabase SQL Editor
```

---

## 🔐 Seguridad

- **anon key** es pública por diseño (RLS protege los datos)
- Políticas RLS: `select` público, `insert/update/delete` solo `authenticated`
- Storage: bucket público para lectura, autenticado para escritura
- Sin Service Role Key en frontend

---

## 📦 Backup / Migración

- **Panel Admin → Backup**: Crea JSON completo en localStorage → descarga
- **Restaurar**: Sube el JSON → borra todo y restaura (imágenes incluidas)
- **Exportar CSV**: Para Excel / migración a otro sistema

---

## 🎯 Uso Diario

| Acción | Cómo |
|--------|------|
| Añadir moneda | Botón "Añadir moneda" → formulario + drag & drop fotos |
| Editar | Click lápiz en tarjeta |
| Eliminar | Click papelera → confirmar |
| Buscar | Escribe en búsqueda (tiempo real) |
| Filtrar | Dropdowns: Estado / País / Año |
| Importar masivo | Admin → Importar CSV → arrastrar archivo |
| Exportar | Admin → Exportar JSON/CSV |
| Cambiar título | Admin → Ajustes → Guardar |

---

## 📝 CSV Formato (Importar)

```csv
nombre,pais,año,valor_facial,composicion,estado,conservacion,descripcion
"2 Euros Andalucía","España",2023,"2 €","Bimetálica","repetida","FDC","Serie CC.AA."
"5 Pesetas 1975","España",1975,"5 Pts","Cobre-níquel","unica","EBC","Ceca Madrid"
"1 Dollar Morgan","EE.UU.",1884,"$1","Plata .900","intercambio","AU","San Francisco"
```

Columnas obligatorias: `nombre, pais, año`  
Opcionales: `valor_facial, composicion, estado, conservacion, descripcion`

---

## 🌐 Dominio Propio (Opcional)

Vercel → Settings → Domains → Add → `tudominio.com`  
Añade en tu proveedor DNS:
```
A     @     76.76.21.21
CNAME www   cname.vercel-dns.com
```
SSL automático ✅

---

## 🆘 Troubleshooting

| Problema | Solución |
|----------|----------|
| Build falla en Vercel | Verifica `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en Environment Variables |
| Login no funciona | Supabase → Authentication → URL Configuration → Site URL = tu URL Vercel |
| Imágenes no suben | ¿Ejecutaste `schema.sql`? ¿Bucket `monedas` existe y es público? |
| Pantalla blanca | Abre DevTools Console → revisa errores de red/JS |
| CORS error | Supabase → Settings → API → CORS origins → añade tu dominio Vercel |

---

## 📄 Licencia

MIT - Úsalo libremente para tu colección numismática.