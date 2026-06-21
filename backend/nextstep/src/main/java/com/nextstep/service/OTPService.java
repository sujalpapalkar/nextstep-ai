package com.nextstep.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
@Slf4j
public class OTPService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    // Store OTP temporarily (email -> OTP data)
    private final Map<String, OTPData> otpStore = new ConcurrentHashMap<>();

    private static class OTPData {
        String otp;
        LocalDateTime expiryTime;
        int attempts;

        OTPData(String otp, LocalDateTime expiryTime) {
            this.otp = otp;
            this.expiryTime = expiryTime;
            this.attempts = 0;
        }
    }

    /**
     * Generate a 6-digit OTP
     */
    public String generateOTP() {
        SecureRandom random = new SecureRandom();
        int otp = 100000 + random.nextInt(900000);
        return String.valueOf(otp);
    }

    /**
     * Send OTP to email for signup verification
     */
    public void sendSignupOTP(String email) {
        String otp = generateOTP();
        LocalDateTime expiryTime = LocalDateTime.now().plusMinutes(10); // 10 min expiry

        // Store OTP
        otpStore.put(email, new OTPData(otp, expiryTime));

        // Send email
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(email);
            message.setSubject("NextStep AI - Email Verification");
            message.setText(
                    "Welcome to NextStep AI!\n\n" +
                            "Your verification code is: " + otp + "\n\n" +
                            "This code will expire in 10 minutes.\n\n" +
                            "If you didn't request this code, please ignore this email.\n\n" +
                            "Best regards,\nNextStep AI Team"
            );
            mailSender.send(message);
            log.info("OTP sent successfully to: {}", email);
        } catch (Exception e) {
            log.error("Failed to send OTP email to: {}", email, e);
            throw new RuntimeException("Failed to send verification email");
        }
    }

    /**
     * Send OTP for password reset
     */
    public void sendPasswordResetOTP(String email) {
        String otp = generateOTP();
        LocalDateTime expiryTime = LocalDateTime.now().plusMinutes(10);

        otpStore.put(email, new OTPData(otp, expiryTime));

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(email);
            message.setSubject("NextStep AI - Password Reset");
            message.setText(
                    "You requested to reset your password.\n\n" +
                            "Your verification code is: " + otp + "\n\n" +
                            "This code will expire in 10 minutes.\n\n" +
                            "If you didn't request this, please ignore this email and your password will remain unchanged.\n\n" +
                            "Best regards,\nNextStep AI Team"
            );
            mailSender.send(message);
            log.info("Password reset OTP sent to: {}", email);
        } catch (Exception e) {
            log.error("Failed to send password reset email to: {}", email, e);
            throw new RuntimeException("Failed to send password reset email");
        }
    }

    /**
     * Verify OTP
     */
    public boolean verifyOTP(String email, String otp) {
        OTPData otpData = otpStore.get(email);

        if (otpData == null) {
            log.warn("No OTP found for email: {}", email);
            return false;
        }

        // Check expiry
        if (LocalDateTime.now().isAfter(otpData.expiryTime)) {
            otpStore.remove(email);
            log.warn("OTP expired for email: {}", email);
            return false;
        }

        // Check attempts (max 5)
        if (otpData.attempts >= 5) {
            otpStore.remove(email);
            log.warn("Too many attempts for email: {}", email);
            return false;
        }

        // Verify OTP
        otpData.attempts++;
        if (otpData.otp.equals(otp)) {
            otpStore.remove(email); // Remove after successful verification
            log.info("OTP verified successfully for: {}", email);
            return true;
        }

        log.warn("Invalid OTP attempt for email: {}", email);
        return false;
    }

    // Add to OTPService.java
    public void sendDeleteAccountOTP(String email) {
        String otp = generateOTP();
        LocalDateTime expiryTime = LocalDateTime.now().plusMinutes(10);

        otpStore.put(email, new OTPData(otp, expiryTime));

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(email);
            message.setSubject("NextStep AI - Account Deletion");
            message.setText(
                    "You requested to delete your account.\n\n" +
                            "Your verification code is: " + otp + "\n\n" +
                            "This code will expire in 10 minutes.\n\n" +
                            "If you didn't request this, please ignore this email.\n\n" +
                            "Best regards,\nNextStep AI Team"
            );
            mailSender.send(message);
            log.info("Delete account OTP sent to: {}", email);
        } catch (Exception e) {
            log.error("Failed to send delete account email to: {}", email, e);
            throw new RuntimeException("Failed to send verification email");
        }
    }

    /**
     * Clear OTP for an email
     */
    public void clearOTP(String email) {
        otpStore.remove(email);
    }
}