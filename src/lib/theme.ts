import { Platform } from 'react-native';

export const INK = '#000';
export const MUTED = '#666';
export const FAINT = '#999';
export const BG = '#fff';
export const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });