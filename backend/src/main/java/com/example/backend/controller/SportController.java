package com.example.backend.controller;

import com.example.backend.entity.Sport;
import com.example.backend.service.SportService;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

import java.util.List;

@RestController
@RequestMapping("/api/sports")
@CrossOrigin(origins = "http://localhost:5173")
public class SportController {

    private final SportService sportService;

    public SportController(SportService sportService) {
        this.sportService = sportService;
    }

    // Get all sports
    @GetMapping
    public List<Sport> getAllSports() {
        return sportService.getAllSports();
    }

    // Get sport by ID
    @GetMapping("/{id}")
    public Sport getSportById(@PathVariable Long id) {
        return sportService.getSportById(id);
    }

    // Add a new sport
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Sport addSport(@RequestBody Sport sport) {
        return sportService.addSport(sport);
    }

    // Update sport
    @PutMapping("/{id}")
    public Sport updateSport(
            @PathVariable Long id,
            @RequestBody Sport sport) {

        return sportService.updateSport(id, sport);
    }

    // Delete sport
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSport(@PathVariable Long id) {
        sportService.deleteSport(id);
    }
}