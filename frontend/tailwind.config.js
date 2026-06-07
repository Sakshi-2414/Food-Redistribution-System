/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        sage: {
          50:'#f4f7f2',100:'#e5eddf',200:'#ccdbc2',300:'#a8c097',
          400:'#7fa071',500:'#5d8251',600:'#486840',700:'#3a5334',
          800:'#30442b',900:'#283924',
        },
        stone: {
          50:'#fafaf9',100:'#f5f5f4',200:'#e7e5e4',300:'#d6d3d1',
          400:'#a8a29e',500:'#78716c',600:'#57534e',700:'#44403c',
          800:'#292524',900:'#1c1917',
        },
      },
      fontFamily: {
        display: ['Fraunces','Georgia','serif'],
        body:    ['DM Sans','system-ui','sans-serif'],
      },
      boxShadow: {
        card:       '0 2px 16px 0 rgba(40,57,36,0.08)',
        'card-hover':'0 8px 32px 0 rgba(40,57,36,0.14)',
        glow:       '0 0 24px 0 rgba(93,130,81,0.18)',
      },
      animation: {
        'fade-in':    'fadeIn 0.4s ease-out',
        'slide-up':   'slideUp 0.4s ease-out',
        'slide-down': 'slideDown 0.3s ease-out',
        'pulse-soft': 'pulseSoft 2s cubic-bezier(0.4,0,0.6,1) infinite',
      },
      keyframes: {
        fadeIn:    { from:{opacity:'0'},                          to:{opacity:'1'} },
        slideUp:   { from:{opacity:'0',transform:'translateY(16px)'}, to:{opacity:'1',transform:'translateY(0)'} },
        slideDown: { from:{opacity:'0',transform:'translateY(-12px)'},to:{opacity:'1',transform:'translateY(0)'} },
        pulseSoft: { '0%,100%':{opacity:'1'}, '50%':{opacity:'0.55'} },
      },
    },
  },
  plugins: [],
}
