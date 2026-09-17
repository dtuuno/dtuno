package com.group09.Client;

import com.group09.Client.Model.Lobby;
import com.group09.Client.Navigation.NavigationController;
import javafx.collections.FXCollections;
import javafx.collections.ObservableList;
import javafx.geometry.Insets;
import javafx.geometry.Pos;
import javafx.scene.Scene;
import javafx.scene.control.*;
import javafx.scene.layout.*;
import javafx.stage.Modality;
import javafx.stage.Stage;

public class JoinGamePopup {

    private final Stage popup;
    private final ObservableList<Lobby> lobbyList;
    private Lobby selectedLobby;
    private String playerName;

    public JoinGamePopup(NavigationController nav, MenuController menuController) {
        popup = new Stage();
        popup.setTitle("Join Game");
        popup.initModality(Modality.WINDOW_MODAL);
        popup.initOwner(nav.getStage());

        BorderPane root = new BorderPane();
        root.setPadding(new Insets(20));
        root.setBackground(new Background(new BackgroundFill(
                UIConstants.APP_BACKGROUND, CornerRadii.EMPTY, Insets.EMPTY
        )));

        // --- Top: search bar ---
        TextField searchField = new TextField();
        searchField.setPromptText("Enter lobby ID...");

        TextField playerNameField = new TextField();
        playerNameField.setPromptText("Enter your name...");

        HBox searchBox = new HBox(10, searchField, playerNameField);
        searchBox.setAlignment(Pos.CENTER_LEFT);
        searchBox.setPadding(new Insets(10));
        root.setTop(searchBox);

        // --- Center: list of lobbies ---
        lobbyList = FXCollections.observableArrayList(menuController.getLobbies());

        ListView<Lobby> lobbyListView = getLobbyListView();

        VBox centerPane = new VBox(10, new Label("Available Lobbies:"), lobbyListView);
        centerPane.setPadding(new Insets(10));
        root.setCenter(centerPane);

        Button joinButton = new Button("Join Game");
        joinButton.setDisable(true);
        Button cancelButton = new Button("Cancel");

        HBox bottomButtons = new HBox(10, joinButton, cancelButton);
        bottomButtons.setAlignment(Pos.CENTER_RIGHT);
        bottomButtons.setPadding(new Insets(10));
        root.setBottom(bottomButtons);

        lobbyListView.getSelectionModel().selectedItemProperty().addListener(
                (obs, oldSelection, newSelection) -> {
                    selectedLobby = newSelection;
                    joinButton.setDisable(disableJoinButton());
                }
        );

        playerNameField.textProperty().addListener((observable, oldValue, newValue) -> {
            playerName = newValue.trim();
            joinButton.setDisable(disableJoinButton());
        });

        joinButton.setOnAction(e -> {
            if (selectedLobby != null) {
                if (playerName.isEmpty()) {
                    new Alert(Alert.AlertType.WARNING, "Please enter your name.").showAndWait();
                    return;
                }

                popup.close();
                menuController.joinLobby(selectedLobby.id, playerName);
            }
        });

        cancelButton.setOnAction(e -> popup.close());

        // Filter logic
        searchField.textProperty().addListener((obs, oldText, newText) -> filterLobbies(newText));

        Scene scene = new Scene(root, 400, 400);
        popup.setScene(scene);
    }

    private ListView<Lobby> getLobbyListView() {
        ListView<Lobby> lobbyListView = new ListView<>(lobbyList);
        lobbyListView.setCellFactory(listView -> new ListCell<>() {
            @Override
            protected void updateItem(Lobby lobby, boolean empty) {
                super.updateItem(lobby, empty);

                if (empty || lobby == null) {
                    setText(null);
                } else {
                    setText(lobby.name);
                }
            }
        });
        lobbyListView.setPlaceholder(new Label("Master has not given Dobby a Lobby"));
        return lobbyListView;
    }

    private boolean disableJoinButton() {
        if (selectedLobby == null || playerName == null) {
            return true;
        }

        return playerName.isEmpty();
    }

    private void filterLobbies(String searchTerm) {
        String term = searchTerm.trim().toLowerCase();
        lobbyList.setAll(lobbyList.filtered(lobby -> lobby.name.toLowerCase().contains(term)));
    }

    public void show() {
        popup.showAndWait();
    }
}
