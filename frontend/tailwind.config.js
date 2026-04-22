/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // NHAI official brand colors
        'nhai-orange':  '#E8500A',   // primary orange — buttons, accents
        'nhai-dark':    '#C23D05',   // hover state
        'nhai-soft':    '#FF7043',   // secondary orange
        'nhai-light':   '#FFF3E0',   // light orange tint — highlights
        'nhai-cream':   '#FFF8F0',   // warm cream — card backgrounds
        // Background shades
        'bg-muted':     '#F5F5F5',   // input fields, table rows
        'bg-orange':    '#FFF3E0',   // orange-tinted section backgrounds
        // Status colors
        'status-danger':  '#C62828',
        'status-warning': '#E65100',
        'status-success': '#2E7D32',
        // Text
        'text-main':    '#1A1A1A',
        'text-muted':   '#555555',
        'text-hint':    '#888888',
        // Borders
        'border-std':   '#E0E0E0',
        'border-orange':'#FFCCBC',
      },
      fontFamily: {
        heading: ['Rajdhani', 'sans-serif'],
        body:    ['Inter', 'sans-serif'],
      },
      fontSize: {
        base: '16px',
      },
      borderRadius: {
        card: '12px',
        btn:  '10px',
      },
      boxShadow: {
        card:   '0 1px 4px rgba(0,0,0,0.08)',
        'card-hover': '0 4px 16px rgba(232,80,10,0.12)',
        btn:    '0 2px 8px rgba(232,80,10,0.25)',
      },
    },
  },
  plugins: [],
}
