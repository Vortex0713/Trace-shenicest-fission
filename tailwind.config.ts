import type { Config } from 'tailwindcss';
export default { content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'], theme: { extend: { colors: { ink:'#12202f', paper:'#f5f7f8', cyan:'#20b8a6', navy:'#17324d', amber:'#f59e0b', danger:'#e65050' }, boxShadow:{soft:'0 12px 35px rgba(25,47,69,.08)'} } }, plugins: [] } satisfies Config;
