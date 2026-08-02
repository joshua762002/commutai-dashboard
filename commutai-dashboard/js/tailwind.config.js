tailwind.config = {
  theme: {
    extend: {
      colors: {
        signal:  { DEFAULT: '#0F1B2D', 50: '#EDF1F6', 100: '#D3DCE8' },
        platform: '#16263D',
        mist:    '#EEF1F0',
        paper:   '#F7F8F6',
        amber:   { DEFAULT: '#FF6A1A', dim: '#9A3F0F' },
        go:      { DEFAULT: '#33D17A', dim: '#155C39' },
        alert:   { DEFAULT: '#FF5D5D', dim: '#7A2323' },
        ink:     '#0B1220',
      },
      fontFamily: {
        signage: ['Rajdhani', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        led: '0 0 12px rgba(255,106,26,0.35)',
      },
    }
  }
}
