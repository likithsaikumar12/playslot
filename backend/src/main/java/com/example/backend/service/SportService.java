package com.example.backend.service;

import com.example.backend.entity.Sport;
import com.example.backend.repository.SportRepository;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class SportService {

    private final SportRepository sportRepository;

    public SportService(SportRepository sportRepository) {
        this.sportRepository = sportRepository;
    }

    // Get all sports
    public List<Sport> getAllSports() {
        return sportRepository.findAll();
    }

    // Get sport by ID
    public Sport getSportById(Long id) {
        return sportRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Sport not found"));
    }

    // Add a new sport
    public Sport addSport(Sport sport) {
        sport.setId(null);
        return sportRepository.save(sport);
    }

    // Update existing sport
    public Sport updateSport(Long id, Sport sport) {

        Sport existingSport = getSportById(id);

        existingSport.setName(sport.getName());
        existingSport.setDescription(sport.getDescription());

        return sportRepository.save(existingSport);
    }

    // Delete sport
    public void deleteSport(Long id) {
        Sport sport = getSportById(id);
        sportRepository.delete(sport);
    }
}