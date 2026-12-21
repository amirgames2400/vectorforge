import { Modal } from '@/components/common/Modal';
import { SignInForm } from './SignInForm';

interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AuthDialog({ open, onClose }: AuthDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Sign in to VectorForge"
      description="Sign in to buy or manage Pro and keep your plan across your devices. Your SVG files are never uploaded."
    >
      <SignInForm />
    </Modal>
  );
}
