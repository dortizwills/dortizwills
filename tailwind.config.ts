import type { Config } from "tailwindcss";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
			maxWidth: {
				// Page content width: 1080 on-screen px, compensating for the root --site-scale zoom
				content: 'calc(1080px / var(--site-scale, 1))',
			},
			screens: {
				'custom': '680px',
			},
			// Sizes as they appear on screen: the root --site-scale zoom shrinks everything, so each is divided by it.
			// 12px is the smallest text on the site and 44px the largest.
			fontSize: Object.fromEntries(([
				['xs', 12, 1.4], ['sm', 13, 1.45], ['base', 14, 1.55], ['lg', 16, 1.6], ['xl', 18, 1.5], ['2xl', 21, 1.35],
				['3xl', 26, 1.25], ['4xl', 32, 1.2], ['5xl', 40, 1.1], ['6xl', 44, 1.08], ['7xl', 44, 1.05],
			] as const).map(([name, px, lineHeight]) => [name, [`calc(${px}px / var(--site-scale, 1))`, String(lineHeight)]])),
			colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))'
				},
				// The defaults are the light standalone pages; deck-pages.css turns them dark inside the deck window.
				editorial: {
					media: 'hsl(var(--editorial-media))',
					bg: 'rgb(var(--ed-bg, 244 245 242) / <alpha-value>)',
					fg: 'rgb(var(--ed-fg, 23 33 27) / <alpha-value>)',
					muted: 'var(--ed-muted, #535F58)',
					accent: 'var(--ed-accent, #4A614C)',
					line: 'var(--ed-line, #D9DDD5)',
					soft: 'var(--ed-soft, #E8EBE5)',
					card: 'var(--ed-card, #FAFBF9)',
					gold: '#B8954F'
				}
			},
			backgroundImage: {
				'gradient-primary': 'linear-gradient(135deg, #2037C9 0%, #101B63 100%)',
				'gradient-secondary': 'linear-gradient(135deg, #D2D4FF 0%, #BEABFD 100%)',
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0'
					},
					to: {
						height: 'var(--radix-accordion-content-height)'
					}
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)'
					},
					to: {
						height: '0'
					}
				}
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out'
			},
			fontFamily: {
				'heading': ['Outfit', 'sans-serif'],
				'body': ['Figtree', 'sans-serif'],
				'display': ['Outfit', 'sans-serif'],
				'sans': ['Figtree', 'sans-serif'],
				'unbounded': ['Outfit', 'sans-serif'],
				'hand': ['Caveat', 'cursive']
			}
		}
	},
	plugins: [require("tailwindcss-animate")],
} satisfies Config;
