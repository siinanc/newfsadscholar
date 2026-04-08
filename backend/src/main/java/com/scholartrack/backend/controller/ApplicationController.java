package com.scholartrack.backend.controller;

import com.scholartrack.backend.model.Application;
import com.scholartrack.backend.repository.ApplicationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/applications")
@CrossOrigin(origins = "http://localhost:3001")
public class ApplicationController {

    @Autowired
    private ApplicationRepository applicationRepository;

    @GetMapping
    public List<Application> getAllApplications() {
        return applicationRepository.findAll();
    }

    @GetMapping("/student")
    public List<Application> getApplicationsByStudent(@RequestParam String email) {
        return applicationRepository.findByEmail(email);
    }

    @PostMapping
    public Application submitApplication(@RequestBody Application application) {
        return applicationRepository.save(application);
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<Application> updateStatus(@PathVariable Long id, @RequestBody java.util.Map<String, String> updates) {
        return applicationRepository.findById(id)
                .map(application -> {
                    application.setStatus(updates.get("status"));
                    return ResponseEntity.ok(applicationRepository.save(application));
                }).orElse(ResponseEntity.notFound().build());
    }
}
