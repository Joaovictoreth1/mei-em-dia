module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        ink: '#13251f',
        muted: '#496259',
        canvas: '#f4f7f5',
        line: '#dce8e1',
        brand: '#14664e',
        deep: '#103b2d',
        mint: '#e0f4e9',
        accent: '#dcf394',
      },
    },
  },
};
