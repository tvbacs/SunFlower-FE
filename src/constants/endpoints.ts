// 1. Định nghĩa các máy chủ API khả dụng
const ENVIRONMENTS = {
  render: 'https://sunflower-backend-api.onrender.com/api',
  vercel: 'https://sunflower-backend-nine.vercel.app/api', 
  local: 'http://172.20.10.3:5000/api',
};

// 2. Chọn máy chủ hiện tại ('vercel' | 'render' | 'local')
const CURRENT_ENV: keyof typeof ENVIRONMENTS = 'vercel';

export const ENDPOINTS = {
  API_URL: ENVIRONMENTS[CURRENT_ENV],
};

