package com.group09.Server;
import org.jspace.*;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

public class Server {


    AtomicBoolean keepRunning = new AtomicBoolean(true);
    List<Thread> threads = Collections.synchronizedList(new ArrayList<>());

    String gateUri = "tcp://0.0.0.0:19999/?keep";
    SpaceRepository spaceRepository = new SpaceRepository();

    Space lobbyListSpace = new SequentialSpace();

    public Server() {
        Thread thread = new Thread(this::serverStart);
        threads.add(thread);
        thread.start();
    }

    public void stop() {
        System.out.println("Stopping server...");
        keepRunning.set(false);
        spaceRepository.closeGates();

        for (Thread thread : threads) {
            thread.interrupt();
        }
        for (Thread thread : threads) {
            try {
                thread.join();
            }
            catch (InterruptedException e) {
                continue;
            }
        }
        System.out.println("Server stopped.");
    }

    private void serverStart() {
        spaceRepository.addGate(gateUri);
        spaceRepository.add("lobbies", lobbyListSpace);
        try
        {
            System.out.println("Server started at " + gateUri);
            while (keepRunning.get()) {
                Object[] result = lobbyListSpace.get(
                        new ActualField("createLobby"),
                        new FormalField(String.class),
                        new FormalField(String.class)
                );
                String lobbyId = (String) result[1];
                String lobbyName = (String) result[2];
                lobbyListSpace.put("lobby", lobbyId, lobbyName);
                Thread thread = new Thread(() -> {
                    StateManager manager = new StateManager(lobbyId, lobbyName, spaceRepository);
                    manager.start();
                    spaceRepository.remove(lobbyId);
                    spaceRepository.remove(lobbyId + "deck");
                    spaceRepository.remove(lobbyId + "discard");
                    for (int i = 0; i < 4; i++) {
                        spaceRepository.remove(lobbyId + i);
                    }
                    threads.remove(Thread.currentThread());
                });
                threads.add(thread);
                thread.start();
            }
        }
        catch (InterruptedException e)
        {
            Thread.currentThread().interrupt();
            return;
        }
    }

    private void listenToPersonalSpace(String DEAN){

    }
}
