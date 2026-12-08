import { useEffect } from "react";
import { Keyboard, TextInput } from "react-native";

// Android edge-to-edge tidak lagi mengecilkan window saat keyboard muncul, jadi
// layar auth memakai KeyboardAvoidingView behavior="padding". Padding itu hanya
// menggeser viewport; input yang posisinya di bawah lipatan tetap perlu
// digulir ke atas agar tidak tertutup keyboard.
export function useKeyboardScroll(scrollRef, offset = 24) {
  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidShow", () => {
      const input = TextInput.State?.currentlyFocusedInput?.();
      if (!input || !scrollRef.current) return;
      // Beri waktu KeyboardAvoidingView mengecilkan viewport dulu.
      setTimeout(() => {
        scrollRef.current?.scrollResponderScrollNativeHandleToKeyboard?.(input, offset, true);
      }, 60);
    });
    return () => sub.remove();
  }, [scrollRef, offset]);
}
