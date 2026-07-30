# Bigua Padel Tour — Etapa 1 (base real)

Este proyecto ya está conectado a tu base de datos real de Supabase.

## Qué incluye esta etapa
- Portada pública que trae los torneos reales desde la base de datos
  (secciones "Activos esta semana" y "Próximos torneos")
- Login y registro de jugadores y administradores de club, usando
  Supabase Auth (cada administrador queda vinculado a su club)

## Qué falta (próximas etapas)
- Panel de administrador: crear torneos, categorías, ver inscriptos
- Inscripción de jugadores a torneos + cobro con Mercado Pago
- Carga de resultados y cálculo automático del ranking / circuito
- Botones de contacto por WhatsApp
- Panel de ascensos/descensos de categoría (manual)

## Cómo publicarlo (sin necesidad de saber programar)
1. Subí esta carpeta a una cuenta de GitHub (se puede arrastrar y soltar
   los archivos desde github.com, no hace falta usar la terminal)
2. Entrá a vercel.com, iniciá sesión con GitHub, y elegí "Import Project"
   sobre este repositorio
3. En "Environment Variables" cargá:
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_ANON_KEY
   (los valores están en el archivo .env.local de esta carpeta)
4. Hacé clic en "Deploy" — en un par de minutos tenés la web publicada
   con una dirección propia (después se le puede poner un dominio como
   www.biguapadeltour.com)

## Importante sobre seguridad de la base de datos
Falta un paso clave antes de publicarla: activar "Row Level Security"
(RLS) en Supabase para que cada club solo pueda ver y modificar sus
propios torneos, y los jugadores no puedan editar datos de otros. Lo
armamos en la próxima etapa junto con el panel de administrador.
