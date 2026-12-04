export const environment = {
  production: true,
  // Producción (habirah.com en GitHub Pages): la API vive en otro dominio (Render), así que va la URL completa.
  // Ese dominio debe estar en CORS_ORIGINS de la API. En local se usa environment.development.ts con el proxy.
  apiUrl: 'https://conjuntosaasback.onrender.com/api/v1',
};
