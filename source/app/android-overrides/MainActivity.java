package com.jhg.dongsaengdiary;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

// 뒤로가기: 열린 창이 있으면 닫고, 노트 안이면 다이어리 첫 화면(표지 목록)으로, 첫 화면이면 홈으로 나감
public class MainActivity extends BridgeActivity {
    private static final String HUB = "https://jhg009964-a11y.github.io/my-little-diary/";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView web = getBridge() != null ? getBridge().getWebView() : null;
                if (web == null) { moveTaskToBack(true); return; }
                String js = "(function(){var o=[].slice.call(document.querySelectorAll('.veil,.lock')).some(function(e){return !e.hidden});"
                    + "if(o){window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));return 'closed';}return 'none';})()";
                web.evaluateJavascript(js, result -> {
                    if (result != null && result.contains("closed")) return;
                    String url = web.getUrl();
                    boolean atHub = url == null || url.equals(HUB) || url.startsWith(HUB + "index.html") || url.startsWith(HUB + "?") || url.startsWith(HUB + "#");
                    if (!atHub) web.loadUrl(HUB);
                    else moveTaskToBack(true);
                });
            }
        });
    }
}
