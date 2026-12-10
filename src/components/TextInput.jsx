import React from 'react';
import { TextInput as RNTextInput } from 'react-native';
import { useTranslatedText } from '../store/language-store';

// TextInput dengan placeholder yang ikut bahasa aktif (kamus + fallback
// jaringan untuk placeholder dinamis). Sisanya diteruskan apa adanya.
export default function TextInput({ placeholder, ...props }) {
  const translated = useTranslatedText(placeholder);
  return <RNTextInput {...props} placeholder={translated} />;
}
