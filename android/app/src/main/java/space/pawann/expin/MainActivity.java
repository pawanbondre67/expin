package space.pawann.expin;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(BankSmsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
