import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/my-app2/', // 👈 저장소 이름 앞뒤로 슬래시(/) 꼭 붙이기!
})
