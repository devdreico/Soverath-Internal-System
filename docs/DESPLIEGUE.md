# Despliegue y verificación

SIS vive en Vercel (proyecto `soverath-internal-system`) y publica en
**https://ss.presentto.online**. Cada push a `main` dispara un despliegue de
producción desde la integración de GitHub.

## Variables de entorno (Vercel → Production)

| Variable | Uso |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave publicable (o `…ANON_KEY`). |
| `NEXT_PUBLIC_FOUNDER_USER_ID` | UUID del Founder autorizado; sin él nadie entra. |
| `GOOGLE_AI_STUDIO_API_KEY` | Asistente (opcional si se usa OpenRouter). |
| `GOOGLE_AI_MODEL` | Modelo de Google AI. |
| `OPENROUTER_API_KEY` | Alternativa de proveedor para el Asistente. |
| `OPENROUTER_MODEL` | Modelo de OpenRouter. |
| `SIS_FOUNDER_USER_ID` | Copia server-side del Founder para `/api/ai/chat`. |

Las variables `NEXT_PUBLIC_*` se incrustan en el build: si cambian, hay que
volver a desplegar.

## Antes de desplegar

```bash
npm ci
npm run check        # typecheck + build de producción
npm run test:e2e     # Playwright: login, redirección, PWA, diseño 360–1280
```

El esquema de Supabase se comprueba con `supabase/verify.sql` en el SQL Editor.
Debe devolver todas las tablas de `0001`–`0006`, las vistas `account_balances` y
`resource_library_counts`, RLS activo y el bucket privado `sis-private`.

## Despliegue

1. Commit y push a `main`.
2. Esperar el despliegue de Vercel (o lanzarlo con `vercel deploy --prod`).
3. Verificar en producción:

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://ss.presentto.online/login
curl -s https://ss.presentto.online/login | grep -o "Acceso privado"
```

4. Abrir `https://ss.presentto.online/login` en móvil y escritorio: debe mostrar
   el formulario, sin mensaje de configuración faltante, sin scroll horizontal y
   con el manifest/PWA activos.

## Reversión

Vercel → Deployments → elegir el despliegue anterior con estado **Ready** →
**Promote to Production**. El dominio vuelve al instante y no requiere cambios
en el repositorio.

## Notas

- `ss.presentto.online` está asignado al proyecto `soverath-internal-system`.
