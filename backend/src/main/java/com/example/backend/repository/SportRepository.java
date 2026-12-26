package com.example.backend.repository;

import com.example.backend.entity.Sport;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SportRepository 
        extends JpaRepository<Sport, Long> {

}