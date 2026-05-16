import React, { createContext, useContext, useState } from 'react';
import { CustomSuccessModal } from '../components/CustomSuccessModal';

export interface AlertContextProps {
  showAlert: (title: string, message: string | React.ReactNode, type?: 'success' | 'error' | 'info', onConfirm?: () => void, onCancel?: () => void) => void;
}

export const AlertContext = createContext<AlertContextProps>({
  showAlert: () => {},
});

export const useAlert = () => useContext(AlertContext);

export const AlertProvider = ({ children }: { children: React.ReactNode }) => {
  const [config, setConfig] = useState<{
    visible: boolean;
    title: string;
    message: string | React.ReactNode;
    type: 'success' | 'error' | 'info';
    onConfirm: () => void;
    onCancel?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'success',
    onConfirm: () => {},
    onCancel: undefined,
  });

  const showAlert = (title: string, message: string | React.ReactNode, type: 'success' | 'error' | 'info' = 'success', onConfirm?: () => void, onCancel?: () => void) => {
    // Tẩy xóa emoji tên lửa nếu có
    const cleanMessage = message;
    const cleanTitle = title.replace(/🚀\s*/g, '');

    setConfig({
      visible: true,
      title: cleanTitle,
      message: cleanMessage,
      type,
      onConfirm: onConfirm || (() => {}),
      onCancel: onCancel,
    });
  };

const handleConfirm = () => {
  const confirmAction = config.onConfirm;
  setConfig(prev => ({ ...prev, visible: false }));
  setTimeout(() => {
    if (confirmAction) {
      confirmAction();
    }
  }, 200); 
};

const handleCancel = () => {
  const cancelAction = config.onCancel;
  setConfig(prev => ({ ...prev, visible: false }));
  if (cancelAction) {
    setTimeout(() => {
      cancelAction();
    }, 200);
  }
};

  return (
    <AlertContext.Provider value={{ showAlert }}>
      
      {children}
      <CustomSuccessModal 
        visible={config.visible}
        title={config.title}
        message={config.message}
        type={config.type}
        onConfirm={handleConfirm}
        onCancel={config.onCancel ? handleCancel : undefined}
        confirmText={config.onCancel ? "Xác nhận" : "Tuyệt vời"}
        cancelText="Hủy bỏ"
      />
    </AlertContext.Provider>
  );
};
