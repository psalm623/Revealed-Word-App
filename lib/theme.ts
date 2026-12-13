// Colours taken from the ministry logo: deep navy/black seal, polished gold rim, white dove.
export const colors = {
  navy: '#0B1F3A',
  navyDeep: '#06142A',
  navyLight: '#16325C',
  gold: '#C9A227',
  goldLight: '#F2D57A',
  goldDark: '#9C7A12',
  cream: '#F8F4EA',
  white: '#FFFFFF',
  text: '#1B1B1F',
  muted: '#6B6B76',
  border: '#EDE5CF',
  danger: '#B3261E',
  success: '#2E7D32',
};

export const gradients = {
  navy: ['#16325C', '#0B1F3A', '#06142A'] as const,
  gold: ['#F2D57A', '#C9A227', '#9C7A12'] as const,
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 12, md: 18, lg: 26 };

export const shadow = {
  shadowColor: '#0B1F3A',
  shadowOpacity: 0.1,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 4,
};
