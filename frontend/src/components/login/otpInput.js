export const sanitizeOtp = (value) => String(value ?? '').replace(/\D/g, '').slice(0, 6);

export const createOtpInputHandlers = (otp, setOtp) => {
  const moveCaretToEnd = (input) => {
    const end = input.value.length;
    input.setSelectionRange(end, end);
  };

  const updateOtp = (nextOtp, input) => {
    setOtp(nextOtp);
    input.value = nextOtp;
    moveCaretToEnd(input);
  };

  return {
    onChange: (event) => {
      const input = event.currentTarget;
      const enteredDigits = sanitizeOtp(input.value);
      const { inputType, data } = event.nativeEvent || {};
      let nextOtp = otp;

      if (enteredDigits.startsWith(otp)) {
        nextOtp = enteredDigits;
      } else if (inputType?.startsWith('delete') && enteredDigits.length < otp.length) {
        nextOtp = otp.slice(0, -1);
      } else if (
        enteredDigits.length === 6 &&
        (inputType === 'insertReplacementText' || sanitizeOtp(data).length === 6)
      ) {
        nextOtp = enteredDigits;
      }

      updateOtp(nextOtp, input);
    },
    onKeyDown: (event) => {
      const { key, ctrlKey, metaKey, shiftKey } = event;
      const isSelectionShortcut =
        (ctrlKey || metaKey) && ['a', 'x'].includes(key.toLowerCase());
      const isCursorNavigation =
        ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key) ||
        (shiftKey && key.startsWith('Arrow'));

      if (key === 'Backspace') {
        event.preventDefault();
        updateOtp(otp.slice(0, -1), event.currentTarget);
      } else if (key === 'Delete' || isSelectionShortcut || isCursorNavigation) {
        event.preventDefault();
      }
    },
    onPaste: (event) => {
      event.preventDefault();
      const pastedDigits = sanitizeOtp(event.clipboardData.getData('text'));
      const nextOtp =
        pastedDigits.length === 6 ? pastedDigits : `${otp}${pastedDigits}`.slice(0, 6);
      updateOtp(nextOtp, event.currentTarget);
    },
    onCut: (event) => event.preventDefault(),
    onContextMenu: (event) => event.preventDefault(),
    onFocus: (event) => moveCaretToEnd(event.currentTarget),
    onClick: (event) => moveCaretToEnd(event.currentTarget),
    onSelect: (event) => {
      const input = event.currentTarget;
      if (input.selectionStart !== input.value.length || input.selectionEnd !== input.value.length) {
        moveCaretToEnd(input);
      }
    },
  };
};
