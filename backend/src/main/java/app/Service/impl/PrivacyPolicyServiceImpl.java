
package app.service.impl;

import org.springframework.stereotype.Service;

import app.dto.PrivacyPolicyResponse;
import app.service.PrivacyPolicyService;

@Service
public class PrivacyPolicyServiceImpl implements PrivacyPolicyService {

    @Override
    public PrivacyPolicyResponse getPrivacyPolicy() {

        return new PrivacyPolicyResponse(
            "Privacy Policy",
            "CitySpace respects your privacy. We collect and use personal information such as your name, email address and booking details to provide our services. Your information is used to manage bookings, improve user experience and provide customer support. We do not sell your personal information. We take reasonable measures to protect your data.",
            "2026-11-14"
        );
    }
}
