/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  safelist: [
    'bg-purple-500/20', 'text-purple-400', 'bg-purple-500/10',
    'border-purple-500/30', 'border-purple-500/50', 'border-purple-500/60',
    'bg-purple-500', 'bg-purple-500/5',
    'bg-blue-500/20', 'text-blue-400', 'bg-blue-500/10',
    'border-blue-500/30', 'border-blue-500/50', 'border-blue-500/60',
    'bg-blue-500', 'bg-blue-500/5',
    'bg-amber-500/20', 'text-amber-400', 'bg-amber-500/10',
    'border-amber-500/30', 'border-amber-500/50', 'border-amber-500/60',
    'bg-amber-500', 'bg-amber-500/5',
    'bg-green-500/20', 'text-green-400', 'bg-green-500/10',
    'border-green-500/30', 'border-green-500/50', 'border-green-500/60',
    'bg-green-500', 'bg-green-500/5',
    'bg-rose-500/20', 'text-rose-400', 'bg-rose-500/10',
    'border-rose-500/30', 'border-rose-500/50', 'border-rose-500/60',
    'bg-rose-500', 'bg-rose-500/5',
    'border-red-500/50', 'bg-red-500/10',
    'bg-gray-700', 'text-gray-300',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
