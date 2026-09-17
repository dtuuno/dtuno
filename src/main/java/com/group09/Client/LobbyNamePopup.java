package com.group09.Client;

import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Scene;
import javafx.scene.control.Button;
import javafx.scene.control.Label;
import javafx.scene.control.TextField;
import javafx.scene.input.KeyCode;
import javafx.scene.layout.*;
import javafx.scene.text.Font;
import javafx.stage.Modality;
import javafx.stage.Stage;

public class LobbyNamePopup extends Stage {

    public LobbyNamePopup(Stage owner, MenuController menuController) {
        initOwner(owner);
        initModality(Modality.WINDOW_MODAL);
        setTitle("Create Lobby");

        Label title = new Label("Create Lobby");
        title.setFont(Font.font(UIConstants.FONT_PRIMARY, 18));
        title.setTextFill(UIConstants.TEXT_PRIMARY);

        TextField lobbyField = new TextField();
        lobbyField.setPromptText("Lobby name...");
        lobbyField.setPrefWidth(280);

        TextField playerField = new TextField();
        playerField.setPromptText("Your name...");
        playerField.setPrefWidth(280);

        Label errorLabel = new Label();
        errorLabel.setStyle("-fx-text-fill: #ff5555;");
        errorLabel.setManaged(false);
        errorLabel.setVisible(false);

        Button cancelBtn = new Button("Cancel");
        Button createBtn = new Button("Create");
        createBtn.setDefaultButton(true);

        Runnable submit = () -> {
            String lobbyName = lobbyField.getText() == null ? "" : lobbyField.getText().trim();
            String playerName = playerField.getText() == null ? "" : playerField.getText().trim();

            if (lobbyName.isEmpty()) {
                showError(errorLabel, "Please enter a lobby name.");
                lobbyField.requestFocus();
                return;
            }
            if (playerName.isEmpty()) {
                showError(errorLabel, "Please enter your name.");
                playerField.requestFocus();
                return;
            }

            menuController.createLobby(lobbyName, playerName);
            close();
        };

        createBtn.setOnAction(e -> submit.run());
        cancelBtn.setOnAction(e -> close());

        lobbyField.setOnKeyPressed(e -> {
            if (e.getCode() == KeyCode.ESCAPE) close();
        });
        playerField.setOnKeyPressed(e -> {
            if (e.getCode() == KeyCode.ESCAPE) close();
        });

        HBox buttons = new HBox(10, cancelBtn, createBtn);
        buttons.setAlignment(Pos.CENTER_RIGHT);

        Label lobbyNameLabel = new Label("Lobby name");
        lobbyNameLabel.setFont(Font.font(UIConstants.FONT_PRIMARY, 12));
        lobbyNameLabel.setTextFill(UIConstants.TEXT_PRIMARY);

        Label playerNameLabel = new Label("Your name");
        playerNameLabel.setFont(Font.font(UIConstants.FONT_PRIMARY, 12));
        playerNameLabel.setTextFill(UIConstants.TEXT_PRIMARY);

        VBox content = new VBox(12, title,
                lobbyNameLabel, lobbyField,
                playerNameLabel, playerField,
                errorLabel,
                buttons
        );
        content.setAlignment(Pos.CENTER_LEFT);
        content.setPadding(new Insets(16));
        content.setBackground(new Background(new BackgroundFill(
                UIConstants.APP_BACKGROUND, new CornerRadii(10), Insets.EMPTY
        )));

        setScene(new Scene(content));
        setResizable(false);
        sizeToScene();
        centerOnScreen();

        setOnShown(e -> lobbyField.requestFocus());
    }

    private void showError(Label label, String msg) {
        label.setText(msg);
        label.setManaged(true);
        label.setVisible(true);
    }
}
