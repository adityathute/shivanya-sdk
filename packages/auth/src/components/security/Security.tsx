"use client";

import { useEffect, useState } from "react";
import {
  Button,
  ConfirmDialog,
  ErrorMessage,
  PasswordInput,
  ShieldCheckIcon,
  Skeleton,
  Typography,
  DeleteIcon,
} from "shivanya-ui";

import { useAuth } from "../../hooks/useAuth";
import { useAuthAction } from "../../hooks/useAuthAction";
import { AuthMessage } from "../shared/AuthMessage";

function SecuritySkeleton({ deletionScheduled }: { deletionScheduled: boolean }) {
  return (
    <div className="shivanya-security-loading" role="status" aria-label="Loading security settings" aria-busy="true">
      <section className="shivanya-security-card shivanya-security-password-card">
        <div className="shivanya-security-card-header">
          <Skeleton width={150} height={18} />
          <Skeleton width="85%" height={13} />
        </div>
        <div className="shivanya-security-fields">
          {[0, 1, 2].map(index => (
            <div className="shivanya-security-field" key={index}>
              <Skeleton width={index === 2 ? 170 : 125} height={16} />
              <Skeleton variant="rounded" width="100%" height={40} />
              {index === 1 && <Skeleton width={135} height={13} />}
            </div>
          ))}
        </div>
        <div className="shivanya-security-actions">
          <Skeleton variant="rounded" className="shivanya-security-skeleton-action" height={40} />
        </div>
      </section>
      <section className={`shivanya-security-card ${deletionScheduled ? "shivanya-security-deletion-scheduled" : "shivanya-security-danger"}`}>
        <div className="shivanya-security-card-header shivanya-security-delete-header">
          <Skeleton width={145} height={18} />
          <Skeleton width="95%" height={13} />
          <Skeleton width="70%" height={13} />
        </div>
        {deletionScheduled ? (
          <div className="shivanya-security-deletion-status">
            <Skeleton variant="circular" width={34} height={34} />
            <div className="shivanya-security-deletion-status-content">
              <Skeleton width="80%" height={18} />
              <Skeleton width="100%" height={13} />
              <Skeleton width="65%" height={13} />
              <Skeleton variant="rounded" className="shivanya-security-skeleton-action" height={40} />
            </div>
          </div>
        ) : (
          <div className="shivanya-security-delete-content">
            <div className="shivanya-security-delete-description">
              <Skeleton variant="rounded" width="100%" height={40} />
            </div>
            <div className="shivanya-security-actions">
              <Skeleton variant="rounded" className="shivanya-security-skeleton-action" height={40} />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export function Security() {
  const { client, logout, clearAuth, user, refreshUser } = useAuth();

  const [authMessage, setAuthMessage] = useState<{
    message: string;
    variant: "danger" | "success" | "warning" | "info";
  } | null>(null);

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [deletionPassword, setDeletionPassword] = useState("");
  const [deletionVerificationToken, setDeletionVerificationToken] =
    useState("");
  const userId = user?.id;
  const [passwordStatus, setPasswordStatus] = useState<{
    client: typeof client;
    userId: typeof userId;
    value: boolean | null;
    error: boolean;
  } | null>(null);
  const [statusAttempt, setStatusAttempt] = useState(0);
  const [googleCallbackPending, setGoogleCallbackPending] = useState(false);
  const statusIsCurrent = passwordStatus !== null && passwordStatus.client === client && passwordStatus.userId === userId;
  const hasPassword = statusIsCurrent ? passwordStatus.value : null;
  const passwordStatusError = statusIsCurrent && passwordStatus.error;
  const securityReady = hasPassword !== null && !googleCallbackPending;
  const [verificationToken, setVerificationToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [newPasswordFieldError, setNewPasswordFieldError] = useState<
    string | undefined
  >();
  const [confirmNewPasswordFieldError, setConfirmNewPasswordFieldError] =
    useState<string | undefined>();
  const [passwordSetupError, setPasswordSetupError] = useState<string | null>(
    null,
  );
  const [passwordSetupSuccess, setPasswordSetupSuccess] = useState<
    string | null
  >(null);
  const [cancelPassword, setCancelPassword] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelSuccess, setCancelSuccess] = useState<string | null>(null);
  const [cancelFormOpen, setCancelFormOpen] = useState(false);
  const [deletionGoogleError, setDeletionGoogleError] = useState<string | null>(
    null,
  );
  const [passwordSetupLoading, setPasswordSetupLoading] = useState(false);
  const [deleteGoogleLoading, setDeleteGoogleLoading] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const changePassword = useAuthAction(async () =>
    client.changePassword({
      current_password: current,
      new_password: next,
      confirm_password: confirm,
    }),
  );

  const verifyDeletion = useAuthAction(async () =>
    client.verifyDeleteAccount(deletionPassword),
  );

  const deletion = useAuthAction(async () =>
    client.deleteAccount(deletionPassword),
  );

  const cancellation = useAuthAction(async () =>
    client.cancelDeleteAccount(cancelPassword),
  );

  useEffect(() => {
    let active = true;

    setPasswordStatus(null);
    void client
      .getConnections()
      .then((value) => {
        if (!active) return;
        if (typeof value.has_password !== "boolean") {
          setPasswordStatus({ client, userId, value: null, error: true });
          return;
        }
        setPasswordStatus({ client, userId, value: value.has_password, error: false });
      })
      .catch(() => {
        if (active) setPasswordStatus({ client, userId, value: null, error: true });
      });

    return () => { active = false; };
  }, [client, userId, statusAttempt]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const googleCode = params.get("google_code");
    const googleAction = params.get("google_action");

    if (googleCode) {
      setGoogleCallbackPending(true);
      params.delete("google_code");
      params.delete("google_action");

      const query = params.toString();

      window.history.replaceState(
        window.history.state,
        "",
        `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
      );

      if (googleAction === "delete") {
        setDeleteGoogleLoading(true);
      } else if (googleAction === "cancel") {
        setCancelFormOpen(true);
        setDeleteGoogleLoading(true);
      } else {
        setPasswordSetupLoading(true);
      }

      void client
        .verifyGooglePassword(googleCode)
        .then(async (result) => {
          if (googleAction === "delete") {
            setDeletionGoogleError(null);
          } else if (googleAction === "cancel") {
            setCancelError(null);
            setCancelSuccess(null);
          } else {
            setPasswordSetupError(null);
          }

          if (googleAction === "delete") {
            await client.verifyDeleteAccount({
              verification_token: result.verification_token,
            });

            setDeletionVerificationToken(result.verification_token);
            setDeleteConfirmOpen(true);
          } else if (googleAction === "cancel") {
            await client.cancelDeleteAccount({
              verification_token: result.verification_token,
            });

            setCancelFormOpen(false);
            setCancelPassword("");
            setCancelError(null);
            setCancelSuccess("Account deletion cancelled successfully.");
            setAuthMessage(null);

            await refreshUser();
          } else {
            setVerificationToken(result.verification_token);
          }
        })
        .catch((error) => {
          const message =
            error instanceof Error
              ? error.message
              : "Google verification failed.";

          if (googleAction === "delete") {
            setDeletionGoogleError(message);
          } else if (googleAction === "cancel") {
            setCancelError(null);
          } else {
            setPasswordSetupError(message);
          }

          setAuthMessage({
            message,
            variant: "danger",
          });
        })
        .finally(() => {
          setPasswordSetupLoading(false);
          setDeleteGoogleLoading(false);
          setGoogleCallbackPending(false);
        });
    }
  }, [client]);

  const verifyGoogleForPassword = async () => {
    if (!securityReady || hasPassword !== false) return;
    setAuthMessage(null);
    setPasswordSetupError(null);
    setPasswordSetupLoading(true);

    try {
      window.location.href = await client.startGooglePasswordVerificationUrl(
        window.location.href,
        "verify-password",
      );
    } catch (error) {
      setPasswordSetupError(
        error instanceof Error
          ? error.message
          : "Unable to start Google verification.",
      );
      setPasswordSetupLoading(false);
    }
  };

  const startGoogleVerification = async (
    purpose: "verify-delete" | "verify-cancel",
  ) => {
    const isCancel = purpose === "verify-cancel";
    setAuthMessage(null);

    if (isCancel) {
      setCancelError(null);
      setCancelSuccess(null);
    } else {
      setDeletionGoogleError(null);
    }

    setDeleteGoogleLoading(true);

    try {
      const returnUrl = new URL(window.location.href);
      returnUrl.searchParams.delete("google_code");
      returnUrl.searchParams.delete("google_action");

      const url = await client.startGooglePasswordVerificationUrl(
        returnUrl.toString(),
        purpose,
      );

      window.location.assign(url);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to start Google verification.";

      if (isCancel) {
        setCancelError(message);
      } else {
        setDeletionGoogleError(message);
      }

      setDeleteGoogleLoading(false);
    }
  };

  const submitCreatePassword = async () => {
    if (!securityReady || hasPassword !== false || !verificationToken) return;
    setAuthMessage(null);
    setPasswordSetupError(null);
    setPasswordSetupSuccess(null);
    setNewPasswordFieldError(undefined);
    setConfirmNewPasswordFieldError(undefined);

    if (newPassword.length < 8) {
      setNewPasswordFieldError("Password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setConfirmNewPasswordFieldError("Passwords do not match.");
      return;
    }

    setPasswordSetupLoading(true);

    try {
      await client.createPassword({
        verification_token: verificationToken,
        new_password: newPassword,
        confirm_password: confirmNewPassword,
      });

      setPasswordStatus({ client, userId, value: true, error: false });
      setPasswordSetupSuccess(
        "Password created successfully. You can now sign in with your email and password.",
      );

      setVerificationToken("");
      setNewPassword("");
      setConfirmNewPassword("");
      setNewPasswordFieldError(undefined);
      setConfirmNewPasswordFieldError(undefined);

      await refreshUser();
    } catch (error) {
      setPasswordSetupError(
        error instanceof Error ? error.message : "Unable to create password.",
      );
    } finally {
      setPasswordSetupLoading(false);
    }
  };

  const cancelDeletion = async () => {
    if (!securityReady) return;
    try {
      if (!hasPassword) {
        await startGoogleVerification("verify-cancel");
        return;
      }

      if (!cancelPassword) {
        setCancelError(
          "Enter your current password to cancel account deletion.",
        );
        return;
      }

      await cancellation.run();
      setCancelPassword("");
      setCancelFormOpen(false);
      setCancelError(null);
      setCancelSuccess("Account deletion cancelled successfully.");

      await refreshUser();
    } catch (error) {
      setCancelError(
        error instanceof Error
          ? error.message
          : "Unable to cancel account deletion.",
      );
    }
  };

  const currentPasswordError =
    changePassword.fieldErrors.current_password ||
    (changePassword.error === "Current password is incorrect."
      ? changePassword.error
      : undefined);

  const newPasswordError =
    changePassword.fieldErrors.new_password ||
    changePassword.fieldErrors.non_field_errors;

  const hasChangePasswordFieldError =
    Object.keys(changePassword.fieldErrors).length > 0 ||
    Boolean(currentPasswordError);

  const deletionScheduledAt =
    (user as { deletion_scheduled_at?: string | null } | null)
      ?.deletion_scheduled_at ?? null;

  const deletionScheduled = Boolean(deletionScheduledAt);

  const getRemainingTime = () => {
    if (!deletionScheduledAt) return null;

    const target = new Date(deletionScheduledAt).getTime();
    const difference = target - Date.now();

    if (difference <= 0) {
      return "Deletion is being processed.";
    }

    const totalMinutes = Math.floor(difference / (1000 * 60));
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    if (days > 0) return `${days}d ${hours}h ${minutes}m remaining`;
    if (hours > 0) return `${hours}h ${minutes}m remaining`;

    return `${minutes}m remaining`;
  };

  const submitPassword = async () => {
    if (!securityReady || hasPassword !== true) return;
    try {
      await changePassword.run();
      setCurrent("");
      setNext("");
      setConfirm("");
      clearAuth();
    } catch {}
  };

  const verifyDeletionPassword = async () => {
    if (!securityReady) return;
    if (!hasPassword) {
      await startGoogleVerification("verify-delete");
      return;
    }

    try {
      await verifyDeletion.run();
      setDeleteConfirmOpen(true);
    } catch {}
  };

  const scheduleDeletion = async () => {
    if (!securityReady) return;
    try {
      if (hasPassword && !deletionVerificationToken) {
        await deletion.run();
      } else if (deletionVerificationToken) {
        await client.deleteAccount({
          verification_token: deletionVerificationToken,
        });
      } else {
        return;
      }

      setDeletionVerificationToken("");
      setDeleteConfirmOpen(false);
      setDeletionPassword("");
      await logout();
    } catch {}
  };

  return (
    <>
      <div className="shivanya-account-section shivanya-security">
        <div className="shivanya-security-header">
          <div className="shivanya-security-title">
            <span className="shivanya-security-title-icon">
              <ShieldCheckIcon size="md" />
            </span>

            <div className="shivanya-security-title-content">
              <Typography as="h3" variant="h3" size="lg" weight="semibold">
                Security
              </Typography>

              <Typography as="p" variant="body" size="xs" color="muted">
                Protect your account and manage sensitive actions.
              </Typography>
            </div>
          </div>
        </div>

        {authMessage && (
          <AuthMessage
            message={authMessage.message}
            variant={authMessage.variant}
            style={{ marginBottom: 0 }}
          />
        )}

        {!securityReady ? (
          passwordStatusError && !googleCallbackPending ? (
            <section className="shivanya-security-card">
              <ErrorMessage size="sm" variant="error">
                Unable to load security settings. Please try again.
              </ErrorMessage>
              <div className="shivanya-security-actions">
                <Button onClick={() => {
                  setPasswordStatus(null);
                  setStatusAttempt(attempt => attempt + 1);
                }}>Retry</Button>
              </div>
            </section>
          ) : <SecuritySkeleton deletionScheduled={deletionScheduled} />
        ) : (
          <>
          <section className="shivanya-security-card shivanya-security-password-card">
            <div className="shivanya-security-card-topline">
              <div className="shivanya-security-card-header">
                <Typography as="h4" variant="body" weight="semibold">
                  {hasPassword ? "Change password" : "Create password"}
                </Typography>

                <Typography as="p" variant="caption" color="muted">
                  {hasPassword
                    ? "Use a new password you do not reuse elsewhere."
                    : "Verify your Google account first, then create a password for email sign-in."}
                </Typography>
              </div>

              {!hasPassword && !verificationToken && (
                <div className="shivanya-security-actions">
                  <Button
                    loading={passwordSetupLoading}
                    onClick={verifyGoogleForPassword}
                  >
                    Verify with Google
                  </Button>
                </div>
              )}
            </div>

            {passwordSetupSuccess && (
              <Typography as="p" variant="caption" color="success">
                {passwordSetupSuccess}
              </Typography>
            )}

            {!hasPassword ? (
              <>
                {passwordSetupError && !authMessage && (
                  <ErrorMessage size="sm" variant="error">
                    {passwordSetupError}
                  </ErrorMessage>
                )}

                {verificationToken && (
                  <>
                    <div className="shivanya-security-fields">
                      <div className="shivanya-security-field">
                        <PasswordInput
                          label="New password"
                          value={newPassword}
                          onChange={(event) => {
                            setNewPassword(event.target.value);
                            setNewPasswordFieldError(undefined);
                            setPasswordSetupError(null);
                          }}
                          helperText="At least 8 characters."
                          fullWidth
                          error={newPasswordFieldError}
                        />
                      </div>

                      <div className="shivanya-security-field">
                        <PasswordInput
                          label="Confirm new password"
                          value={confirmNewPassword}
                          onChange={(event) => {
                            setConfirmNewPassword(event.target.value);
                            setConfirmNewPasswordFieldError(undefined);
                            setPasswordSetupError(null);
                          }}
                          fullWidth
                          error={confirmNewPasswordFieldError}
                        />
                      </div>
                    </div>

                    <div className="shivanya-security-actions">
                      <Button
                        loading={passwordSetupLoading}
                        disabled={!newPassword || !confirmNewPassword}
                        onClick={submitCreatePassword}
                      >
                        Create password
                      </Button>
                    </div>
                  </>
                )}
              </>
            ) : (
              <>
                {!hasChangePasswordFieldError && changePassword.error && (
                  <ErrorMessage size="sm" variant="error">
                    {changePassword.error}
                  </ErrorMessage>
                )}

                <div className="shivanya-security-fields">
                  <div className="shivanya-security-field">
                    <PasswordInput
                      label="Current password"
                      value={current}
                      onChange={(event) => setCurrent(event.target.value)}
                      fullWidth
                      error={currentPasswordError}
                    />
                  </div>

                  <div className="shivanya-security-field">
                    <PasswordInput
                      label="New password"
                      value={next}
                      onChange={(event) => setNext(event.target.value)}
                      helperText="At least 8 characters."
                      fullWidth
                      error={newPasswordError}
                    />
                  </div>

                  <div className="shivanya-security-field">
                    <PasswordInput
                      label="Confirm new password"
                      value={confirm}
                      onChange={(event) => setConfirm(event.target.value)}
                      fullWidth
                      error={changePassword.fieldErrors.confirm_password}
                    />
                  </div>
                </div>

                <div className="shivanya-security-actions">
                  <Button
                    loading={changePassword.loading}
                    onClick={submitPassword}
                  >
                    Change password
                  </Button>
                </div>
              </>
            )}
          </section>

        <section
          className={`shivanya-security-card ${
            deletionScheduled
              ? "shivanya-security-deletion-scheduled"
              : "shivanya-security-danger"
          }`}
        >
          <div className="shivanya-security-card-header shivanya-security-delete-header">
            <div className="shivanya-security-delete-title">
              <DeleteIcon size="sm" />
              <Typography as="h4" variant="body" weight="semibold">
                Delete account
              </Typography>
            </div>

            <Typography as="p" variant="caption" color="muted">
              {deletionScheduled
                ? "Your account is scheduled for deletion."
                : "Your account can be scheduled for deletion. This action should only be used when you are sure."}
            </Typography>
          </div>

          {deletionScheduled ? (
            <div className="shivanya-security-deletion-status">
              <div className="shivanya-security-deletion-status-icon">!</div>

              <div className="shivanya-security-deletion-status-content">
                <Typography as="h4" variant="body" weight="semibold">
                  Account deletion scheduled
                </Typography>

                <Typography as="p" variant="caption" color="muted">
                  Your account will be permanently deleted after the deletion
                  period ends.
                </Typography>

                <div className="shivanya-security-deletion-timer">
                  {getRemainingTime()}
                </div>

                <div className="shivanya-security-deletion-actions">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setCancelError(null);
                      setCancelFormOpen((open) => !open);
                    }}
                  >
                    Cancel deletion
                  </Button>
                </div>

                {cancelSuccess && (
                  <Typography as="p" variant="caption" color="success">
                    {cancelSuccess}
                  </Typography>
                )}

                {cancelFormOpen && (
                  <div className="shivanya-security-cancel-form">
                    {hasPassword ? (
                      <div className="shivanya-security-field">
                        <PasswordInput
                          value={cancelPassword}
                          onChange={(event) => {
                            setCancelPassword(event.target.value);
                            setCancelError(null);
                          }}
                          placeholder="Current password"
                          fullWidth
                          error={cancelError ?? undefined}
                        />
                      </div>
                    ) : (
                      <Typography as="p" variant="caption" color="muted">
                        Verify the Google account linked to{" "}
                        {user?.email ?? "your account"} to cancel deletion.
                      </Typography>
                    )}

                    {!hasPassword && cancelError && !authMessage && (
                      <ErrorMessage size="sm" variant="error">
                        {cancelError}
                      </ErrorMessage>
                    )}

                    <div className="shivanya-security-actions">
                      <Button
                        loading={cancellation.loading || deleteGoogleLoading}
                        onClick={cancelDeletion}
                      >
                        {hasPassword
                          ? "Confirm cancellation"
                          : "Verify with Google"}
                      </Button>
                    </div>
                  </div>
                )}

                {cancellation.error && (
                  <ErrorMessage size="sm" variant="error">
                    {cancellation.error}
                  </ErrorMessage>
                )}
              </div>
            </div>
          ) : (
            <div className="shivanya-security-delete-content">
              <div className="shivanya-security-delete-description">
                {hasPassword ? (
                  <div className="shivanya-security-field">
                    <PasswordInput
                      value={deletionPassword}
                      onChange={(event) =>
                        setDeletionPassword(event.target.value)
                      }
                      placeholder="Current password"
                      fullWidth
                      error={verifyDeletion.fieldErrors.current_password}
                    />
                  </div>
                ) : (
                  <Typography as="p" variant="caption" color="muted">
                    This account has no password. Verify the Google account
                    linked to {user?.email ?? "your account"} to continue.
                  </Typography>
                )}

                {!hasPassword && deletionGoogleError && !authMessage && (
                  <ErrorMessage size="sm" variant="error">
                    {deletionGoogleError}
                  </ErrorMessage>
                )}

                {Object.keys(verifyDeletion.fieldErrors).length === 0 &&
                  verifyDeletion.error && (
                    <ErrorMessage size="sm" variant="error">
                      {verifyDeletion.error}
                    </ErrorMessage>
                  )}
              </div>

              <div className="shivanya-security-actions">
                <Button
                  variant="danger"
                  loading={
                    verifyDeletion.loading ||
                    (!hasPassword && deleteGoogleLoading)
                  }
                  onClick={verifyDeletionPassword}
                >
                  {hasPassword
                    ? "Schedule account deletion"
                    : "Verify with Google"}
                </Button>
              </div>
            </div>
          )}
        </section>
          </>
        )}
      </div>

      <ConfirmDialog
        open={securityReady && deleteConfirmOpen}
        title="Schedule account deletion"
        message="Are you sure you want to schedule your account for deletion? Your account will be scheduled for deletion and can be restored before the deletion period ends."
        confirmText="Schedule deletion"
        cancelText="Cancel"
        variant="danger"
        size="md"
        onCancel={() => {
          setDeleteConfirmOpen(false);
          setDeletionVerificationToken("");
        }}
        onConfirm={scheduleDeletion}
      />
    </>
  );
}
