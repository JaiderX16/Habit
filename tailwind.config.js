/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}", // Asegura que Tailwind escanee todos los componentes y utilidades
  ],
  theme: {
    extend: {
      // Configuración de sombras y colores personalizados si son necesarios
    },
  },
  plugins: [],
}