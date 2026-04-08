/** @type {import('tailwindcss').Config} */
export default {
	content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
	theme: {
	  extend: {
		colors: {
		  background: {
			DEFAULT: '#F5F5F5',
		  },
		  foreground: {
			DEFAULT: '#1E1E1E',
		  },
		  primary: {
			DEFAULT: '#1E88E5',
			light: '#42A5F5',
			foreground: '#ffffff',
		  },
		  secondary: {
			DEFAULT: '#42A5F5',
			foreground: '#ffffff',
		  },
		  accent: {
			DEFAULT: '#FFCA28',
			foreground: '#1E1E1E',
		  },
		  border: {
			DEFAULT: 'hsl(0, 0%, 89.8%)',
			dark: 'hsl(0, 0%, 14.9%)',
		  },
		},
		keyframes: {
		  'shimmer-slide': {
			to: {
			  transform: 'translateY(-50%)',
			},
		  },
		  'spin-around': {
			to: {
			  transform: 'rotate(1turn)',
			},
		  },
		},
		animation: {
		  'shimmer-slide': 'shimmer-slide var(--speed) linear infinite',
		  'spin-around': 'spin-around var(--speed) linear infinite',
		},
	  },
	},
	plugins: [require('tailwindcss-animate')],
  };
  