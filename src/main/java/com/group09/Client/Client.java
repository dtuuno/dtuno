package com.group09.Client;

import com.group09.Client.Navigation.NavigationController;
import javafx.application.Application;
import javafx.stage.Stage;

public class Client extends Application {

    @Override
    public void start(Stage stage) throws Exception {
        NavigationController nav = new NavigationController(stage);

        stage.setTitle("UNO");
        nav.showStartscreen();
        stage.show();
    }
}
