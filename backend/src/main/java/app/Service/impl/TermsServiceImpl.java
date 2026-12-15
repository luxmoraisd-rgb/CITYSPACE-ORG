
package app.service.impl;

import org.springframework.stereotype.Service;

import app.dto.TermsResponse;
import app.service.TermsService;

@Service
public class TermsServiceImpl implements TermsService {

    @Override
    public TermsResponse getTermsAndConditions() {

        return new TermsResponse(
            "Terms & Conditions",
            "By using CitySpace, you agree to use the platform responsibly. Users must provide accurate information, follow venue rules, and comply with booking and cancellation policies. CitySpace reserves the right to update these terms.",
            "2026-11-14"
        );
    }
}

