package com.group09.Client;

import com.group09.Client.GameController.MockGameController;
import com.group09.Client.Navigation.NavigationController;
import javafx.collections.FXCollections;
import javafx.collections.ObservableList;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Parent;
import javafx.scene.Scene;
import javafx.scene.control.Button;
import javafx.scene.control.Label;
import javafx.scene.control.ListView;
import javafx.scene.control.TextField;
import javafx.scene.layout.*;
import javafx.scene.text.Font;
import javafx.stage.Modality;
import javafx.stage.Stage;

public class StartscreenView {

    private final VBox root;
    private MenuController menuController;

    public StartscreenView(NavigationController nav, MenuController menuController) {
        this.menuController = menuController;
        Label title = new Label("UNO");
        title.setFont(Font.font(UIConstants.FONT_PRIMARY,28));
        title.setTextFill(UIConstants.TEXT_PRIMARY);

        Button createGame = new Button("Create Game");
        Button joinGame = new Button("Join Game");

        createGame.setPrefWidth(220);
        joinGame.setPrefWidth(220);

        createGame.setOnAction(e -> nav.showLobbyNamePopup(menuController));

        joinGame.setOnAction(e -> nav.showJoinGamePopup(menuController));


        VBox buttons = new VBox(12, createGame, joinGame);
        buttons.setAlignment(Pos.CENTER);

        root = new VBox(30, title, buttons);
        root.setAlignment(Pos.CENTER);
        root.setPadding(new Insets(30));
        root.setBackground(new Background(new BackgroundFill(
                UIConstants.APP_BACKGROUND, CornerRadii.EMPTY, Insets.EMPTY
        )));
    }

    public Parent getRoot() {
        return root;
    }
}

