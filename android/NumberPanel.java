package com.voltx.panel;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.IOException;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import okhttp3.Dns;
import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;
import okhttp3.ResponseBody;

/**
 * Standalone Android Java Number Panel & 20-Minute Live OTP Monitor.
 * Fetches real numbers from the API according to the selected range (no random number generation).
 */
public class NumberPanel {

    public static final String DEFAULT_BASE_URL = "https://api.2oo9.cloud/MXS47FLFX0U/tnevs/@public/api";
    public static final String DEFAULT_AUTH_HEADER = "mauthapi";

    public static final String ENDPOINT_LIVE_ACCESS = "/liveaccess";
    public static final String ENDPOINT_CONSOLE = "/console";
    public static final String ENDPOINT_GET_NUMBER = "/getnum";
    public static final String ENDPOINT_OTP_LIST = "/success-otp";

    public static final long POLL_INTERVAL_MS = 3500L;
    public static final long OTP_WATCH_DURATION_MS = 20L * 60L * 1000L;
    public static final int GET_NUM_MAX_RETRIES = 5;
    public static final long GET_NUM_RETRY_DELAY_MS = 800L;

    private static final String PREFS_NAME = "voltx_number_panel_prefs";
    private static final String KEY_BASE_URL = "panel_base_url";
    private static final String KEY_AUTH_HEADER = "panel_auth_header";
    private static final String KEY_API_KEY = "panel_api_key";
    private static final String KEY_SELECTED_RANGE = "selected_range";
    private static final String KEY_SAVED_NUMBERS = "saved_num_otp_list";
    private static final String KEY_USED_NUMBERS = "panel_used_numbers";
    private static final String KEY_FLAGGED_RANGES = "flagged_non_target_ranges";
    private static final String KEY_CONFIRMED_RANGES = "confirmed_target_ranges";

    private static final MediaType JSON_MEDIA_TYPE = MediaType.get("application/json; charset=utf-8");

    private static final Set<String> NON_TARGET_SERVICES = new HashSet<>();
    private static final String[] TARGET_KEYWORDS = new String[]{
            "facebook", "fb-", "fb ", "فيسبوك", "ফেসবুক", "फेसबुक"
    };

    static {
        NON_TARGET_SERVICES.add("instagram");
        NON_TARGET_SERVICES.add("whatsapp");
        NON_TARGET_SERVICES.add("tiktok");
        NON_TARGET_SERVICES.add("telegram");
        NON_TARGET_SERVICES.add("snapchat");
        NON_TARGET_SERVICES.add("twitter");
        NON_TARGET_SERVICES.add("google");
        NON_TARGET_SERVICES.add("youtube");
    }

    private static final Pattern OTP_KEYWORD_PATTERN = Pattern.compile(
            "(?i)(?:FB[-\\s:]?|code(?:\\s+is|\\s+est\\s+le)?[:\\s]+)(\\d{4,8})\\b"
    );
    private static final Pattern OTP_SPLIT_PATTERN = Pattern.compile("\\b(\\d{3})[\\s-](\\d{3})\\b");
    private static final Pattern OTP_FALLBACK_PATTERN = Pattern.compile("\\b(\\d{4,8})\\b");

    // -------------------------------------------------------------------------
    // Data Models
    // -------------------------------------------------------------------------

    public static class RangeItem {
        public final String sid;
        public final String range;
        public final String countryFlag;
        public final String countryName;

        public RangeItem(String sid, String range, String countryFlag, String countryName) {
            this.sid = sid;
            this.range = range;
            this.countryFlag = countryFlag;
            this.countryName = countryName;
        }
    }

    public static class ConsoleHit {
        public final String sid;
        public final String range;
        public final long time;
        public final String message;
        public final String otpPreview;

        public ConsoleHit(String sid, String range, long time, String message, String otpPreview) {
            this.sid = sid;
            this.range = range;
            this.time = time;
            this.message = message;
            this.otpPreview = otpPreview;
        }
    }

    public static class SavedNumberEntry {
        public final String number;
        public String range;
        public String otpStatus;
        public long otpExpireTime;
        public String extractedOtp;
        public long createdAt;

        public SavedNumberEntry(
                String number,
                String range,
                String otpStatus,
                long otpExpireTime,
                String extractedOtp,
                long createdAt
        ) {
            this.number = number;
            this.range = range;
            this.otpStatus = otpStatus;
            this.otpExpireTime = otpExpireTime;
            this.extractedOtp = extractedOtp;
            this.createdAt = createdAt;
        }

        public JSONObject toJson() {
            JSONObject obj = new JSONObject();
            try {
                obj.put("number", number);
                obj.put("range", range);
                obj.put("otpStatus", otpStatus);
                obj.put("otpExpireTime", otpExpireTime);
                obj.put("extractedOtp", extractedOtp == null ? "" : extractedOtp);
                obj.put("createdAt", createdAt);
            } catch (Exception ignored) {
            }
            return obj;
        }

        public static SavedNumberEntry fromJson(JSONObject obj) {
            return new SavedNumberEntry(
                    obj.optString("number", ""),
                    obj.optString("range", ""),
                    obj.optString("otpStatus", "Monitoring"),
                    obj.optLong("otpExpireTime", 0L),
                    obj.optString("extractedOtp", ""),
                    obj.optLong("createdAt", 0L)
            );
        }

        public String formattedCountdown() {
            if (!"Monitoring".equals(otpStatus) || otpExpireTime <= 0L) {
                return "00m 00s left";
            }
            long remainMs = Math.max(0L, otpExpireTime - System.currentTimeMillis());
            long totalSec = remainMs / 1000L;
            long mins = totalSec / 60L;
            long secs = totalSec % 60L;
            return String.format(Locale.US, "%02dm %02ds left", mins, secs);
        }
    }

    public static class OtpItem {
        public final String otpId;
        public final String number;
        public final String message;
        public final String directOtp;
        public final String sid;
        public final long time;

        public OtpItem(String otpId, String number, String message, String directOtp, String sid, long time) {
            this.otpId = otpId;
            this.number = number;
            this.message = message;
            this.directOtp = directOtp;
            this.sid = sid;
            this.time = time;
        }
    }

    public interface PanelListener {
        void onLiveRangesUpdated(List<RangeItem> ranges);

        void onConsoleHitsUpdated(List<ConsoleHit> hits);

        void onNumberAllocated(SavedNumberEntry entry);

        void onNumberAllocationError(String message);

        void onSavedListChanged(List<SavedNumberEntry> entries);

        void onOtpFound(SavedNumberEntry entry, String otpCode);

        void onOtpExpired(SavedNumberEntry entry);

        void onStatusMessage(String message);
    }

    // -------------------------------------------------------------------------
    // Country Lookup & Calling Code Helper
    // -------------------------------------------------------------------------

    public static class CountryInfo {
        public final String code;
        public final String flag;
        public final String name;

        public CountryInfo(String code, String flag, String name) {
            this.code = code;
            this.flag = flag;
            this.name = name;
        }
    }

    public static class StrippedNumber {
        public final String countryCode;
        public final String nationalNumber;

        public StrippedNumber(String countryCode, String nationalNumber) {
            this.countryCode = countryCode;
            this.nationalNumber = nationalNumber;
        }
    }

    public static final class CountryLookup {
        private static final Map<String, CountryInfo> PREFIX_MAP = new HashMap<>();
        private static final int MAX_PREFIX_LEN = 4;

        static {
            add("1", "\uD83C\uDDFA\uD83C\uDDF8", "USA / Canada");
            add("7", "\uD83C\uDDF7\uD83C\uDDFA", "Russia");
            add("20", "\uD83C\uDDEA\uD83C\uDDEC", "Egypt");
            add("27", "\uD83C\uDDFF\uD83C\uDDE6", "South Africa");
            add("30", "\uD83C\uDDEC\uD83C\uDDF7", "Greece");
            add("31", "\uD83C\uDDF3\uD83C\uDDF1", "Netherlands");
            add("32", "\uD83C\uDDE7\uD83C\uDDEA", "Belgium");
            add("33", "\uD83C\uDDEB\uD83C\uDDF7", "France");
            add("34", "\uD83C\uDDEA\uD83C\uDDF8", "Spain");
            add("36", "\uD83C\uDDED\uD83C\uDDFA", "Hungary");
            add("39", "\uD83C\uDDEE\uD83C\uDDF9", "Italy");
            add("40", "\uD83C\uDDF7\uD83C\uDDF4", "Romania");
            add("41", "\uD83C\uDDE8\uD83C\uDDED", "Switzerland");
            add("43", "\uD83C\uDDE6\uD83C\uDDF9", "Austria");
            add("44", "\uD83C\uDDEC\uD83C\uDDE7", "United Kingdom");
            add("45", "\uD83C\uDDE9\uD83C\uDDF0", "Denmark");
            add("46", "\uD83C\uDDF8\uD83C\uDDEA", "Sweden");
            add("47", "\uD83C\uDDF3\uD83C\uDDF4", "Norway");
            add("48", "\uD83C\uDDF5\uD83C\uDDF1", "Poland");
            add("49", "\uD83C\uDDE9\uD83C\uDDEA", "Germany");
            add("51", "\uD83C\uDDF5\uD83C\uDDEA", "Peru");
            add("52", "\uD83C\uDDF2\uD83C\uDDFD", "Mexico");
            add("53", "\uD83C\uDDE8\uD83C\uDDFA", "Cuba");
            add("54", "\uD83C\uDDE6\uD83C\uDDF7", "Argentina");
            add("55", "\uD83C\uDDE7\uD83C\uDDF7", "Brazil");
            add("56", "\uD83C\uDDE8\uD83C\uDDF1", "Chile");
            add("57", "\uD83C\uDDE8\uD83C\uDDF4", "Colombia");
            add("58", "\uD83C\uDDFB\uD83C\uDDEA", "Venezuela");
            add("60", "\uD83C\uDDF2\uD83C\uDDFE", "Malaysia");
            add("61", "\uD83C\uDDE6\uD83C\uDDFA", "Australia");
            add("62", "\uD83C\uDDEE\uD83C\uDDE9", "Indonesia");
            add("63", "\uD83C\uDDF5\uD83C\uDDED", "Philippines");
            add("64", "\uD83C\uDDF3\uD83C\uDDFF", "New Zealand");
            add("65", "\uD83C\uDDF8\uD83C\uDDEC", "Singapore");
            add("66", "\uD83C\uDDF9\uD83C\uDDED", "Thailand");
            add("81", "\uD83C\uDDEF\uD83C\uDDF5", "Japan");
            add("82", "\uD83C\uDDF0\uD83C\uDDF7", "South Korea");
            add("84", "\uD83C\uDDFB\uD83C\uDDF3", "Vietnam");
            add("86", "\uD83C\uDDE8\uD83C\uDDF3", "China");
            add("90", "\uD83C\uDDF9\uD83C\uDDF7", "Turkey");
            add("91", "\uD83C\uDDEE\uD83C\uDDF3", "India");
            add("92", "\uD83C\uDDF5\uD83C\uDDF0", "Pakistan");
            add("93", "\uD83C\uDDE6\uD83C\uDDEB", "Afghanistan");
            add("94", "\uD83C\uDDF1\uD83C\uDDF0", "Sri Lanka");
            add("95", "\uD83C\uDDF2\uD83C\uDDF2", "Myanmar");
            add("98", "\uD83C\uDDEE\uD83C\uDDF7", "Iran");
            add("212", "\uD83C\uDDF2\uD83C\uDDE6", "Morocco");
            add("213", "\uD83C\uDDE9\uD83C\uDDFF", "Algeria");
            add("216", "\uD83C\uDDF9\uD83C\uDDF3", "Tunisia");
            add("218", "\uD83C\uDDF1\uD83C\uDDFE", "Libya");
            add("220", "\uD83C\uDDEC\uD83C\uDDF2", "Gambia");
            add("221", "\uD83C\uDDF8\uD83C\uDDF3", "Senegal");
            add("223", "\uD83C\uDDF2\uD83C\uDDF1", "Mali");
            add("224", "\uD83C\uDDEC\uD83C\uDDF3", "Guinea");
            add("225", "\uD83C\uDDE8\uD83C\uDDEE", "Ivory Coast");
            add("226", "\uD83C\uDDE7\uD83C\uDDEB", "Burkina Faso");
            add("227", "\uD83C\uDDF3\uD83C\uDDEA", "Niger");
            add("228", "\uD83C\uDDF9\uD83C\uDDEC", "Togo");
            add("229", "\uD83C\uDDE7\uD83C\uDDEF", "Benin");
            add("231", "\uD83C\uDDF1\uD83C\uDDF7", "Liberia");
            add("232", "\uD83C\uDDF8\uD83C\uDDF1", "Sierra Leone");
            add("233", "\uD83C\uDDEC\uD83C\uDDED", "Ghana");
            add("234", "\uD83C\uDDF3\uD83C\uDDEC", "Nigeria");
            add("235", "\uD83C\uDDF9\uD83C\uDDE9", "Chad");
            add("237", "\uD83C\uDDE8\uD83C\uDDF2", "Cameroon");
            add("243", "\uD83C\uDDE8\uD83C\uDDE9", "DR Congo");
            add("244", "\uD83C\uDDE6\uD83C\uDDF4", "Angola");
            add("249", "\uD83C\uDDF8\uD83C\uDDE9", "Sudan");
            add("251", "\uD83C\uDDEA\uD83C\uDDF9", "Ethiopia");
            add("252", "\uD83C\uDDF8\uD83C\uDDF4", "Somalia");
            add("254", "\uD83C\uDDF0\uD83C\uDDEA", "Kenya");
            add("255", "\uD83C\uDDF9\uD83C\uDDFF", "Tanzania");
            add("256", "\uD83C\uDDFA\uD83C\uDDEC", "Uganda");
            add("260", "\uD83C\uDDFF\uD83C\uDDF2", "Zambia");
            add("261", "\uD83C\uDDF2\uD83C\uDDEC", "Madagascar");
            add("263", "\uD83C\uDDFF\uD83C\uDDFC", "Zimbabwe");
            add("351", "\uD83C\uDDF5\uD83C\uDDF9", "Portugal");
            add("353", "\uD83C\uDDEE\uD83C\uDDEA", "Ireland");
            add("358", "\uD83C\uDDEB\uD83C\uDDEE", "Finland");
            add("359", "\uD83C\uDDE7\uD83C\uDDEC", "Bulgaria");
            add("370", "\uD83C\uDDF1\uD83C\uDDF9", "Lithuania");
            add("371", "\uD83C\uDDF1\uD83C\uDDFB", "Latvia");
            add("372", "\uD83C\uDDEA\uD83C\uDDEA", "Estonia");
            add("373", "\uD83C\uDDF2\uD83C\uDDE9", "Moldova");
            add("374", "\uD83C\uDDE6\uD83C\uDDF2", "Armenia");
            add("375", "\uD83C\uDDE7\uD83C\uDDFE", "Belarus");
            add("380", "\uD83C\uDDFA\uD83C\uDDE6", "Ukraine");
            add("381", "\uD83C\uDDF7\uD83C\uDDF8", "Serbia");
            add("385", "\uD83C\uDDED\uD83C\uDDF7", "Croatia");
            add("420", "\uD83C\uDDE8\uD83C\uDDFF", "Czechia");
            add("421", "\uD83C\uDDF8\uD83C\uDDF0", "Slovakia");
            add("852", "\uD83C\uDDED\uD83C\uDDF0", "Hong Kong");
            add("855", "\uD83C\uDDF0\uD83C\uDDED", "Cambodia");
            add("856", "\uD83C\uDDF1\uD83C\uDDE6", "Laos");
            add("880", "\uD83C\uDDE7\uD83C\uDDE9", "Bangladesh");
            add("886", "\uD83C\uDDF9\uD83C\uDDFC", "Taiwan");
            add("961", "\uD83C\uDDF1\uD83C\uDDE7", "Lebanon");
            add("962", "\uD83C\uDDEF\uD83C\uDDF4", "Jordan");
            add("963", "\uD83C\uDDF8\uD83C\uDDFE", "Syria");
            add("964", "\uD83C\uDDEE\uD83C\uDDF6", "Iraq");
            add("965", "\uD83C\uDDF0\uD83C\uDDFC", "Kuwait");
            add("966", "\uD83C\uDDF8\uD83C\uDDE6", "Saudi Arabia");
            add("967", "\uD83C\uDDFE\uD83C\uDDEA", "Yemen");
            add("968", "\uD83C\uDDF4\uD83C\uDDF2", "Oman");
            add("971", "\uD83C\uDDE6\uD83C\uDDEA", "UAE");
            add("972", "\uD83C\uDDEE\uD83C\uDDF1", "Israel");
            add("974", "\uD83C\uDDF6\uD83C\uDDE6", "Qatar");
            add("977", "\uD83C\uDDF3\uD83C\uDDF5", "Nepal");
            add("992", "\uD83C\uDDF9\uD83C\uDDEF", "Tajikistan");
            add("993", "\uD83C\uDDF9\uD83C\uDDF2", "Turkmenistan");
            add("994", "\uD83C\uDDE6\uD83C\uDDFF", "Azerbaijan");
            add("995", "\uD83C\uDDEC\uD83C\uDDEA", "Georgia");
            add("996", "\uD83C\uDDF0\uD83C\uDDEC", "Kyrgyzstan");
            add("998", "\uD83C\uDDFA\uD83C\uDDFF", "Uzbekistan");
            add("1809", "\uD83C\uDDE9\uD83C\uDDF4", "Dominican Republic");
            add("1876", "\uD83C\uDDEF\uD83C\uDDF2", "Jamaica");
        }

        private static void add(String code, String flag, String name) {
            PREFIX_MAP.put(code, new CountryInfo(code, flag, name));
        }

        public static CountryInfo lookup(String digitsOrRange) {
            String digits = digitsOrRange == null ? "" : digitsOrRange.replaceAll("\\D", "");
            int max = Math.min(MAX_PREFIX_LEN, digits.length());
            for (int len = max; len >= 1; len--) {
                String prefix = digits.substring(0, len);
                CountryInfo info = PREFIX_MAP.get(prefix);
                if (info != null) {
                    return info;
                }
            }
            return new CountryInfo("", "\uD83C\uDF10", "Unknown");
        }

        public static StrippedNumber stripCountryCode(String fullDigits) {
            String digits = fullDigits == null ? "" : fullDigits.replaceAll("\\D", "");
            CountryInfo info = lookup(digits);
            if (!info.code.isEmpty() && digits.length() > info.code.length()) {
                return new StrippedNumber(info.code, digits.substring(info.code.length()));
            }
            return new StrippedNumber("", digits);
        }
    }

    // -------------------------------------------------------------------------
    // Instance Fields
    // -------------------------------------------------------------------------

    private final Context appContext;
    private final SharedPreferences prefs;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private final OkHttpClient primaryClient;
    private final OkHttpClient ipv4FallbackClient;

    private final ExecutorService networkExecutor = Executors.newCachedThreadPool();
    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(2);

    private final Set<String> panelUsed = Collections.synchronizedSet(new HashSet<>());
    private final Map<String, Future<?>> activeWatchers = new ConcurrentHashMap<>();
    private final AtomicBoolean pollingActive = new AtomicBoolean(false);
    private ScheduledFuture<?> pollingFuture;

    private volatile PanelListener listener;

    public NumberPanel(Context context) {
        this.appContext = context.getApplicationContext();
        this.prefs = appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        this.panelUsed.addAll(prefs.getStringSet(KEY_USED_NUMBERS, new HashSet<>()));

        this.primaryClient = new OkHttpClient.Builder()
                .connectTimeout(12, TimeUnit.SECONDS)
                .readTimeout(15, TimeUnit.SECONDS)
                .writeTimeout(12, TimeUnit.SECONDS)
                .retryOnConnectionFailure(true)
                .build();

        this.ipv4FallbackClient = new OkHttpClient.Builder()
                .dns(new Dns() {
                    @Override
                    public List<InetAddress> lookup(String hostname) throws UnknownHostException {
                        List<InetAddress> all = Dns.SYSTEM.lookup(hostname);
                        List<InetAddress> v4 = new ArrayList<>();
                        for (InetAddress addr : all) {
                            if (addr instanceof Inet4Address) {
                                v4.add(addr);
                            }
                        }
                        return v4.isEmpty() ? all : v4;
                    }
                })
                .connectTimeout(12, TimeUnit.SECONDS)
                .readTimeout(15, TimeUnit.SECONDS)
                .writeTimeout(12, TimeUnit.SECONDS)
                .retryOnConnectionFailure(true)
                .build();
    }

    public void setListener(PanelListener listener) {
        this.listener = listener;
    }

    // -------------------------------------------------------------------------
    // Secure API Config (stored in SharedPreferences; never hardcoded)
    // -------------------------------------------------------------------------

    public void configureApi(String baseUrl, String authHeader, String apiKey) {
        SharedPreferences.Editor ed = prefs.edit();
        if (baseUrl != null && !baseUrl.trim().isEmpty()) {
            ed.putString(KEY_BASE_URL, baseUrl.trim().replaceAll("/+$", ""));
        }
        if (authHeader != null && !authHeader.trim().isEmpty()) {
            ed.putString(KEY_AUTH_HEADER, authHeader.trim());
        }
        if (apiKey != null) {
            ed.putString(KEY_API_KEY, apiKey.trim());
        }
        ed.apply();
    }

    public String getBaseUrl() {
        return prefs.getString(KEY_BASE_URL, DEFAULT_BASE_URL);
    }

    public String getAuthHeader() {
        return prefs.getString(KEY_AUTH_HEADER, DEFAULT_AUTH_HEADER);
    }

    public String getApiKey() {
        return prefs.getString(KEY_API_KEY, "");
    }

    public boolean hasApiKey() {
        return !getApiKey().trim().isEmpty();
    }

    // -------------------------------------------------------------------------
    // Range Selection & Validation
    // -------------------------------------------------------------------------

    public static String normalizeRangeInput(String raw) {
        if (raw == null) return "";
        return raw.trim().toUpperCase(Locale.US);
    }

    public static boolean isValidRangePattern(String range) {
        String normalized = normalizeRangeInput(range);
        if (normalized.isEmpty()) return false;
        int xCount = 0;
        for (int i = 0; i < normalized.length(); i++) {
            if (normalized.charAt(i) == 'X') {
                xCount++;
            }
        }
        return xCount >= 2;
    }

    public void setSelectedRange(String range) {
        String normalized = normalizeRangeInput(range);
        prefs.edit().putString(KEY_SELECTED_RANGE, normalized).apply();
    }

    public String getSelectedRange() {
        return prefs.getString(KEY_SELECTED_RANGE, "");
    }

    public void flagNonTargetRange(String range) {
        Set<String> set = new HashSet<>(prefs.getStringSet(KEY_FLAGGED_RANGES, new HashSet<>()));
        set.add(normalizeRangeInput(range));
        prefs.edit().putStringSet(KEY_FLAGGED_RANGES, set).apply();
    }

    public void confirmTargetRange(String range) {
        Set<String> set = new HashSet<>(prefs.getStringSet(KEY_CONFIRMED_RANGES, new HashSet<>()));
        set.add(normalizeRangeInput(range));
        prefs.edit().putStringSet(KEY_CONFIRMED_RANGES, set).apply();
    }

    // -------------------------------------------------------------------------
    // Live Polling (LIVE_ACCESS + CONSOLE)
    // -------------------------------------------------------------------------

    public void startPolling() {
        if (pollingActive.getAndSet(true)) {
            return;
        }
        pollingFuture = scheduler.scheduleWithFixedDelay(new Runnable() {
            @Override
            public void run() {
                if (!pollingActive.get()) return;
                refreshLiveAccess();
                refreshConsole();
            }
        }, 0L, POLL_INTERVAL_MS, TimeUnit.MILLISECONDS);
    }

    public void stopPolling() {
        pollingActive.set(false);
        if (pollingFuture != null) {
            pollingFuture.cancel(false);
            pollingFuture = null;
        }
    }

    public void destroy() {
        stopPolling();
        for (Future<?> f : activeWatchers.values()) {
            f.cancel(true);
        }
        activeWatchers.clear();
        scheduler.shutdownNow();
        networkExecutor.shutdownNow();
    }

    public void refreshLiveAccess() {
        networkExecutor.execute(new Runnable() {
            @Override
            public void run() {
                try {
                    String body = executeGet(getBaseUrl() + ENDPOINT_LIVE_ACCESS);
                    List<RangeItem> items = parseLiveAccess(body);
                    postToMain(() -> {
                        if (listener != null) listener.onLiveRangesUpdated(items);
                    });
                } catch (Exception e) {
                    postToMain(() -> {
                        if (listener != null) listener.onStatusMessage("Live access error: " + e.getMessage());
                    });
                }
            }
        });
    }

    public void refreshConsole() {
        networkExecutor.execute(new Runnable() {
            @Override
            public void run() {
                try {
                    String body = executeGet(getBaseUrl() + ENDPOINT_CONSOLE);
                    List<ConsoleHit> hits = parseConsoleHits(body);
                    postToMain(() -> {
                        if (listener != null) listener.onConsoleHitsUpdated(hits);
                    });
                } catch (Exception e) {
                    postToMain(() -> {
                        if (listener != null) listener.onStatusMessage("Console error: " + e.getMessage());
                    });
                }
            }
        });
    }

    // -------------------------------------------------------------------------
    // Auto Number Allocation (Form-based range -> POST /getnum, no random fallback)
    // -------------------------------------------------------------------------

    public void fetchAutoNumber(final String rangeOverride) {
        final String selectedRange = normalizeRangeInput(
                rangeOverride != null && !rangeOverride.trim().isEmpty() ? rangeOverride : getSelectedRange()
        );
        if (!isValidRangePattern(selectedRange)) {
            postToMain(() -> {
                if (listener != null) {
                    listener.onNumberAllocationError("Range must include at least 2 X wildcards (e.g. 26134XXXXXX).");
                }
            });
            return;
        }
        if (!hasApiKey()) {
            postToMain(() -> {
                if (listener != null) {
                    listener.onNumberAllocationError("API key is not configured.");
                }
            });
            return;
        }

        setSelectedRange(selectedRange);

        networkExecutor.execute(new Runnable() {
            @Override
            public void run() {
                String lastError = "Failed to allocate number.";
                String ridForRequest = selectedRange.replaceAll("X+$", "");
                if (ridForRequest.isEmpty()) {
                    ridForRequest = selectedRange;
                }

                for (int attempt = 1; attempt <= GET_NUM_MAX_RETRIES; attempt++) {
                    try {
                        JSONObject payload = new JSONObject();
                        payload.put("rid", ridForRequest);

                        String responseBody = executePost(getBaseUrl() + ENDPOINT_GET_NUMBER, payload.toString());
                        JSONObject root = new JSONObject(responseBody);
                        JSONObject meta = root.optJSONObject("meta");
                        int code = meta != null ? meta.optInt("code", 0) : 0;

                        if (code != 200) {
                            lastError = root.optString("message", "Allocation error (" + code + ")");
                            if (attempt < GET_NUM_MAX_RETRIES) {
                                Thread.sleep(GET_NUM_RETRY_DELAY_MS);
                                continue;
                            }
                            break;
                        }

                        JSONObject data = root.optJSONObject("data");
                        if (data == null) {
                            lastError = "Empty number payload from API.";
                            continue;
                        }

                        String rawFull = data.optString("full_number", "");
                        String digitsOnly = rawFull.replaceAll("\\D", "");
                        if (digitsOnly.isEmpty()) {
                            lastError = "Invalid number returned by API.";
                            continue;
                        }

                        synchronized (panelUsed) {
                            if (panelUsed.contains(digitsOnly)) {
                                lastError = "Duplicate number skipped, retrying.";
                                if (attempt < GET_NUM_MAX_RETRIES) {
                                    Thread.sleep(GET_NUM_RETRY_DELAY_MS);
                                    continue;
                                }
                                break;
                            }
                            panelUsed.add(digitsOnly);
                            prefs.edit().putStringSet(KEY_USED_NUMBERS, new HashSet<>(panelUsed)).apply();
                        }

                        copyToClipboard("VOLTX Number", "+" + digitsOnly);

                        long now = System.currentTimeMillis();
                        SavedNumberEntry entry = new SavedNumberEntry(
                                digitsOnly,
                                selectedRange,
                                "Monitoring",
                                now + OTP_WATCH_DURATION_MS,
                                "",
                                now
                        );
                        upsertSavedNumber(entry);
                        startOtpWatcher(entry);

                        postToMain(() -> {
                            if (listener != null) {
                                listener.onNumberAllocated(entry);
                                listener.onSavedListChanged(getSavedNumbers());
                            }
                        });
                        return;
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        lastError = "Interrupted.";
                        break;
                    } catch (Exception ex) {
                        lastError = ex.getMessage() != null ? ex.getMessage() : "Network error.";
                        if (attempt < GET_NUM_MAX_RETRIES) {
                            try {
                                Thread.sleep(GET_NUM_RETRY_DELAY_MS);
                            } catch (InterruptedException ignored) {
                                Thread.currentThread().interrupt();
                                break;
                            }
                        }
                    }
                }

                final String finalErr = lastError;
                postToMain(() -> {
                    if (listener != null) {
                        listener.onNumberAllocationError(finalErr);
                    }
                });
            }
        });
    }

    // -------------------------------------------------------------------------
    // 20-Minute Live OTP Watcher & Smart OTP Extraction
    // -------------------------------------------------------------------------

    public void resumeActiveWatchers() {
        long now = System.currentTimeMillis();
        List<SavedNumberEntry> list = getSavedNumbers();
        boolean changed = false;
        for (SavedNumberEntry entry : list) {
            if ("Monitoring".equals(entry.otpStatus)) {
                if (entry.otpExpireTime <= now) {
                    entry.otpStatus = "Expired";
                    entry.otpExpireTime = 0L;
                    changed = true;
                } else if (!activeWatchers.containsKey(entry.number)) {
                    startOtpWatcher(entry);
                }
            }
        }
        if (changed) {
            saveAllNumbers(list);
            postToMain(() -> {
                if (listener != null) listener.onSavedListChanged(getSavedNumbers());
            });
        }
    }

    public void startOtpWatcher(final SavedNumberEntry entry) {
        if (entry == null || entry.number.isEmpty()) return;
        Future<?> existing = activeWatchers.remove(entry.number);
        if (existing != null) {
            existing.cancel(true);
        }

        Future<?> future = networkExecutor.submit(new Runnable() {
            @Override
            public void run() {
                String rawNum = entry.number.replaceAll("\\D", "");
                Set<String> baselineFingerprints = new HashSet<>();

                try {
                    List<OtpItem> initial = fetchOtpListSync();
                    for (OtpItem item : initial) {
                        String phone = item.number.replaceAll("\\D", "");
                        if (phoneMatches(phone, rawNum)) {
                            baselineFingerprints.add(otpFingerprint(item));
                        }
                    }
                } catch (Exception ignored) {
                }

                long deadline = entry.otpExpireTime > 0L
                        ? entry.otpExpireTime
                        : System.currentTimeMillis() + OTP_WATCH_DURATION_MS;

                while (!Thread.currentThread().isInterrupted() && System.currentTimeMillis() < deadline) {
                    try {
                        List<OtpItem> otps = fetchOtpListSync();
                        for (OtpItem item : otps) {
                            String phone = item.number.replaceAll("\\D", "");
                            if (!phoneMatches(phone, rawNum)) {
                                continue;
                            }
                            String fp = otpFingerprint(item);
                            if (baselineFingerprints.contains(fp)) {
                                continue;
                            }
                            String code = extractOtp(item.directOtp, item.message);
                            if (code != null && !code.isEmpty()) {
                                markOtpFound(entry.number, code);
                                activeWatchers.remove(entry.number);
                                return;
                            }
                        }
                        Thread.sleep(POLL_INTERVAL_MS);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        return;
                    } catch (Exception ignored) {
                        try {
                            Thread.sleep(POLL_INTERVAL_MS);
                        } catch (InterruptedException ie) {
                            Thread.currentThread().interrupt();
                            return;
                        }
                    }
                }

                markOtpExpired(entry.number);
                activeWatchers.remove(entry.number);
            }
        });

        activeWatchers.put(entry.number, future);
    }

    private void markOtpFound(String numberDigits, String code) {
        List<SavedNumberEntry> list = getSavedNumbers();
        SavedNumberEntry matched = null;
        for (SavedNumberEntry item : list) {
            if (item.number.equals(numberDigits)) {
                item.otpStatus = "OTP: " + code;
                item.extractedOtp = code;
                item.otpExpireTime = 0L;
                matched = item;
                break;
            }
        }
        if (matched != null) {
            saveAllNumbers(list);
            copyToClipboard("VOLTX OTP", code);
            final SavedNumberEntry finalMatched = matched;
            postToMain(() -> {
                if (listener != null) {
                    listener.onOtpFound(finalMatched, code);
                    listener.onSavedListChanged(getSavedNumbers());
                }
            });
        }
    }

    private void markOtpExpired(String numberDigits) {
        List<SavedNumberEntry> list = getSavedNumbers();
        SavedNumberEntry matched = null;
        for (SavedNumberEntry item : list) {
            if (item.number.equals(numberDigits) && "Monitoring".equals(item.otpStatus)) {
                item.otpStatus = "Expired";
                item.otpExpireTime = 0L;
                matched = item;
                break;
            }
        }
        if (matched != null) {
            saveAllNumbers(list);
            final SavedNumberEntry finalMatched = matched;
            postToMain(() -> {
                if (listener != null) {
                    listener.onOtpExpired(finalMatched);
                    listener.onSavedListChanged(getSavedNumbers());
                }
            });
        }
    }

    private static boolean phoneMatches(String phone, String rawNum) {
        if (phone.isEmpty() || rawNum.isEmpty()) return false;
        return phone.contains(rawNum) || rawNum.contains(phone);
    }

    public static String otpFingerprint(OtpItem item) {
        if (item.otpId != null && !item.otpId.trim().isEmpty()) {
            return item.otpId.trim();
        }
        String phone = item.number.replaceAll("\\D", "");
        String raw = phone + "|" + item.sid + "|" + item.message;
        return String.valueOf(raw.hashCode());
    }

    public static String extractOtp(String directOtpField, String message) {
        if (directOtpField != null) {
            String digits = directOtpField.replaceAll("\\D", "");
            if (digits.length() >= 4 && digits.length() <= 8) {
                return digits;
            }
        }
        if (message == null || message.trim().isEmpty()) {
            return null;
        }
        Matcher kw = OTP_KEYWORD_PATTERN.matcher(message);
        if (kw.find()) {
            return kw.group(1);
        }
        Matcher split = OTP_SPLIT_PATTERN.matcher(message);
        if (split.find()) {
            return split.group(1) + split.group(2);
        }
        Matcher fallback = OTP_FALLBACK_PATTERN.matcher(message);
        if (fallback.find()) {
            return fallback.group(1);
        }
        return null;
    }

    // -------------------------------------------------------------------------
    // Saved Num & OTP Persistence (Single / Delete All)
    // -------------------------------------------------------------------------

    public synchronized List<SavedNumberEntry> getSavedNumbers() {
        String raw = prefs.getString(KEY_SAVED_NUMBERS, "[]");
        List<SavedNumberEntry> list = new ArrayList<>();
        try {
            JSONArray arr = new JSONArray(raw);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.optJSONObject(i);
                if (obj != null) {
                    SavedNumberEntry entry = SavedNumberEntry.fromJson(obj);
                    if (!entry.number.isEmpty()) {
                        list.add(entry);
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return list;
    }

    private synchronized void saveAllNumbers(List<SavedNumberEntry> list) {
        JSONArray arr = new JSONArray();
        for (SavedNumberEntry item : list) {
            arr.put(item.toJson());
        }
        prefs.edit().putString(KEY_SAVED_NUMBERS, arr.toString()).apply();
    }

    private synchronized void upsertSavedNumber(SavedNumberEntry entry) {
        List<SavedNumberEntry> list = getSavedNumbers();
        list.removeIf(item -> item.number.equals(entry.number));
        list.add(0, entry);
        saveAllNumbers(list);
    }

    public synchronized void deleteSavedNumber(String numberDigits) {
        Future<?> f = activeWatchers.remove(numberDigits);
        if (f != null) {
            f.cancel(true);
        }
        List<SavedNumberEntry> list = getSavedNumbers();
        list.removeIf(item -> item.number.equals(numberDigits));
        saveAllNumbers(list);
        postToMain(() -> {
            if (listener != null) listener.onSavedListChanged(getSavedNumbers());
        });
    }

    public synchronized void deleteAllSavedNumbers() {
        for (Future<?> f : activeWatchers.values()) {
            f.cancel(true);
        }
        activeWatchers.clear();
        saveAllNumbers(new ArrayList<>());
        postToMain(() -> {
            if (listener != null) listener.onSavedListChanged(new ArrayList<>());
        });
    }

    public void copyToClipboard(final String label, final String value) {
        postToMain(() -> {
            ClipboardManager cm = (ClipboardManager) appContext.getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) {
                cm.setPrimaryClip(ClipData.newPlainText(label, value));
            }
        });
    }

    // -------------------------------------------------------------------------
    // JSON Parsers (LIVE_ACCESS, CONSOLE, OTP_LIST)
    // -------------------------------------------------------------------------

    public List<RangeItem> parseLiveAccess(String body) {
        List<RangeItem> result = new ArrayList<>();
        Set<String> flagged = prefs.getStringSet(KEY_FLAGGED_RANGES, new HashSet<>());
        Set<String> confirmed = prefs.getStringSet(KEY_CONFIRMED_RANGES, new HashSet<>());

        try {
            JSONObject root = new JSONObject(body);
            JSONObject data = root.optJSONObject("data");
            JSONArray services = data != null ? data.optJSONArray("services") : root.optJSONArray("services");
            if (services == null) return result;

            Set<String> seenRanges = new HashSet<>();
            for (int i = 0; i < services.length(); i++) {
                JSONObject svc = services.optJSONObject(i);
                if (svc == null) continue;
                String sid = svc.optString("sid", "").trim();
                if (!"FACEBOOK".equalsIgnoreCase(sid)) {
                    continue;
                }
                JSONArray ranges = svc.optJSONArray("ranges");
                if (ranges == null) continue;

                for (int j = 0; j < ranges.length(); j++) {
                    String range = normalizeRangeInput(ranges.optString(j, ""));
                    if (range.isEmpty() || seenRanges.contains(range)) continue;
                    if (flagged.contains(range) && !confirmed.contains(range)) {
                        continue;
                    }
                    seenRanges.add(range);
                    CountryInfo info = CountryLookup.lookup(range);
                    result.add(new RangeItem(sid, range, info.flag, info.name));
                }
            }
        } catch (Exception ignored) {
        }
        return result;
    }

    public static List<ConsoleHit> parseConsoleHits(String body) {
        Map<String, ConsoleHit> deduped = new LinkedHashMap<>();
        try {
            JSONObject root = new JSONObject(body);
            JSONObject data = root.optJSONObject("data");
            JSONArray hits = data != null ? data.optJSONArray("hits") : root.optJSONArray("hits");
            if (hits == null) return new ArrayList<>();

            for (int i = 0; i < hits.length(); i++) {
                JSONObject hit = hits.optJSONObject(i);
                if (hit == null) continue;

                String sid = hit.optString("sid", "").trim();
                String range = normalizeRangeInput(hit.optString("range", ""));
                long time = hit.optLong("time", 0L);
                String message = hit.optString("message", "");

                if (NON_TARGET_SERVICES.contains(sid.toLowerCase(Locale.US))) {
                    continue;
                }

                String lowerSid = sid.toLowerCase(Locale.US);
                String lowerMsg = message.toLowerCase(Locale.US);
                boolean isTarget = "facebook".equals(lowerSid) || containsTargetKeyword(lowerMsg);
                if (!isTarget) {
                    continue;
                }

                String key = sid + "|" + range + "|" + time + "|" + message;
                if (!deduped.containsKey(key)) {
                    String preview = extractOtp(null, message);
                    deduped.put(key, new ConsoleHit(sid, range, time, message, preview != null ? preview : ""));
                }
            }
        } catch (Exception ignored) {
        }

        List<ConsoleHit> list = new ArrayList<>(deduped.values());
        Collections.sort(list, new Comparator<ConsoleHit>() {
            @Override
            public int compare(ConsoleHit a, ConsoleHit b) {
                return Long.compare(b.time, a.time);
            }
        });
        if (list.size() > 100) {
            return new ArrayList<>(list.subList(0, 100));
        }
        return list;
    }

    private static boolean containsTargetKeyword(String lowerText) {
        for (String kw : TARGET_KEYWORDS) {
            if (lowerText.contains(kw.toLowerCase(Locale.US))) {
                return true;
            }
        }
        return false;
    }

    private List<OtpItem> fetchOtpListSync() throws IOException {
        String body = executeGet(getBaseUrl() + ENDPOINT_OTP_LIST);
        return parseOtpList(body);
    }

    public static List<OtpItem> parseOtpList(String body) {
        List<OtpItem> items = new ArrayList<>();
        if (body == null || body.trim().isEmpty()) return items;

        try {
            JSONArray array = null;
            String trimmed = body.trim();
            if (trimmed.startsWith("[")) {
                array = new JSONArray(trimmed);
            } else {
                JSONObject root = new JSONObject(trimmed);
                Object dataObj = root.opt("data");
                if (dataObj instanceof JSONArray) {
                    array = (JSONArray) dataObj;
                } else if (dataObj instanceof JSONObject) {
                    JSONObject dataJson = (JSONObject) dataObj;
                    array = dataJson.optJSONArray("otps");
                    if (array == null) {
                        array = dataJson.optJSONArray("hits");
                    }
                }
            }

            if (array == null) return items;

            for (int i = 0; i < array.length(); i++) {
                JSONObject obj = array.optJSONObject(i);
                if (obj == null) continue;

                String otpId = obj.optString("otp_id", "");
                String number = firstNonEmpty(obj, "number", "phone");
                String message = firstNonEmpty(obj, "message", "sms", "code");
                String directOtp = obj.optString("otp", "");
                String sid = firstNonEmpty(obj, "sid", "service");
                long time = obj.optLong("time", 0L);

                items.add(new OtpItem(otpId, number, message, directOtp, sid, time));
            }
        } catch (Exception ignored) {
        }
        return items;
    }

    private static String firstNonEmpty(JSONObject obj, String... keys) {
        for (String k : keys) {
            String v = obj.optString(k, "").trim();
            if (!v.isEmpty()) return v;
        }
        return "";
    }

    // -------------------------------------------------------------------------
    // Resilient HTTP Helpers (Primary + IPv4 Fallback)
    // -------------------------------------------------------------------------

    private String executeGet(String url) throws IOException {
        Request request = new Request.Builder()
                .url(url)
                .get()
                .addHeader(getAuthHeader(), getApiKey())
                .addHeader("Accept", "application/json")
                .build();
        return executeWithFallback(request);
    }

    private String executePost(String url, String jsonBody) throws IOException {
        RequestBody body = RequestBody.create(jsonBody, JSON_MEDIA_TYPE);
        Request request = new Request.Builder()
                .url(url)
                .post(body)
                .addHeader(getAuthHeader(), getApiKey())
                .addHeader("Accept", "application/json")
                .addHeader("Content-Type", "application/json")
                .build();
        return executeWithFallback(request);
    }

    private String executeWithFallback(Request request) throws IOException {
        try {
            return runCall(primaryClient, request);
        } catch (IOException primaryEx) {
            return runCall(ipv4FallbackClient, request);
        }
    }

    private String runCall(OkHttpClient client, Request request) throws IOException {
        try (Response response = client.newCall(request).execute()) {
            ResponseBody body = response.body();
            return body != null ? body.string() : "";
        }
    }

    private void postToMain(Runnable r) {
        if (Looper.myLooper() == Looper.getMainLooper()) {
            r.run();
        } else {
            mainHandler.post(r);
        }
    }
}
