package com.group09.Client;

import com.group09.Client.Navigation.NavigationController;
import javafx.collections.FXCollections;
import javafx.collections.ObservableList;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Parent;
import javafx.scene.control.*;
import javafx.scene.layout.*;

public class LobbyView {

    private final BorderPane root;

    private final ObservableList<String> playerListItems;
    private final ListView<String> playerListView;

    private final Button startButton;
    private final Button leaveButton;

    private final boolean isCreator;

    public LobbyView(NavigationController nav, MenuController menuController, boolean isCreator) {
        this.isCreator = isCreator;
        root = new BorderPane();
        root.setPadding(new Insets(20));
        root.setBackground(new Background(new BackgroundFill(
                UIConstants.APP_BACKGROUND, CornerRadii.EMPTY, Insets.EMPTY
        )));

        playerListItems = FXCollections.observableArrayList();
        menuController.keepPlayerListUpdated(playerListItems);

        playerListView = new ListView<>(playerListItems);
        playerListView.setPrefWidth(200);

        double cellHeight = 24;
        playerListView.setPrefHeight(cellHeight * 4);
        playerListView.setMaxHeight(cellHeight * 4);

        playerListView.setPlaceholder(new Label("No players yet"));

        Label playersLabel = new Label("Players:");
        playersLabel.setTextFill(UIConstants.TEXT_PRIMARY);
        VBox leftPane = new VBox(10, playersLabel, playerListView);
        leftPane.setAlignment(Pos.TOP_CENTER);
        leftPane.setPadding(new Insets(10));
        root.setLeft(leftPane);

        ChatView chatView = new ChatView(menuController);
        root.setCenter(chatView.getRoot());

        startButton = new Button("Start Game");
        leaveButton = new Button("Leave Lobby");

        startButton.setPrefWidth(120);
        leaveButton.setPrefWidth(120);

        startButton.setDisable(!isCreator);

        startButton.setOnAction(e -> menuController.startGame());
        leaveButton.setOnAction(e -> menuController.leaveLobby());

        HBox bottomButtons = new HBox(10, startButton, leaveButton);
        bottomButtons.setAlignment(Pos.CENTER_RIGHT);
        bottomButtons.setPadding(new Insets(10));
        root.setBottom(bottomButtons);
    }

    public Parent getRoot() {
        return root;
    }

    public ObservableList<String> getPlayerListItems() {
        return playerListItems;
    }

    public void addPlayer(String playerName) {
        if (!playerListItems.contains(playerName)) {
            playerListItems.add(playerName);
        }
    }

    public void removePlayer(String playerName) {
        playerListItems.remove(playerName);
    }
}
