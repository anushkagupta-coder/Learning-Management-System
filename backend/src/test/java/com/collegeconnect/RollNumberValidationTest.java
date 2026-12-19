package com.collegeconnect;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.collegeconnect.auth.AuthService;
import com.collegeconnect.common.exception.ApiException;
import org.junit.jupiter.api.Test;

class RollNumberValidationTest {

    @Test
    void allowsNumericRollNumbersBetween1And500AndAlphanumericCodes() {
        assertThat(AuthService.normalizeAndValidateRollNumber("1")).isEqualTo("1");
        assertThat(AuthService.normalizeAndValidateRollNumber(" 42 ")).isEqualTo("42");
        assertThat(AuthService.normalizeAndValidateRollNumber("500")).isEqualTo("500");
        assertThat(AuthService.normalizeAndValidateRollNumber("cs2026001")).isEqualTo("CS2026001");
    }

    @Test
    void rejectsNumericRollNumbersOutside1To500() {
        assertThatThrownBy(() -> AuthService.normalizeAndValidateRollNumber("0"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("between 1 and 500");

        assertThatThrownBy(() -> AuthService.normalizeAndValidateRollNumber("501"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("between 1 and 500");

        assertThatThrownBy(() -> AuthService.normalizeAndValidateRollNumber("   "))
                .isInstanceOf(ApiException.class);
    }
}
