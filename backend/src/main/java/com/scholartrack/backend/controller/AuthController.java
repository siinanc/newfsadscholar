package com.scholartrack.backend.controller;

import com.scholartrack.backend.model.User;
import com.scholartrack.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:3001")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    private String hashPassword(String password) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hashedBytes = md.digest(password.getBytes());
            StringBuilder sb = new StringBuilder();
            for (byte b : hashedBytes) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException(e);
        }
    }

    @PostMapping("/signup")
    public ResponseEntity<?> registerUser(@RequestBody User user) {
        if (userRepository.findByEmail(user.getEmail()).isPresent()) {
            return ResponseEntity.badRequest().body("Error: Email is already registered!");
        }
        user.setPassword(hashPassword(user.getPassword()));
        User saved = userRepository.save(user);
        System.out.println("✅ NEW REGISTRATION: " + saved.getName() + " (" + saved.getEmail() + ") as " + saved.getRole());
        user.setPassword(null);
        return ResponseEntity.ok(user);
    }

    @CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001"})
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody User loginReq) {
        Optional<User> userOpt = userRepository.findByEmail(loginReq.getEmail())
                .filter(u -> u.getPassword().equals(hashPassword(loginReq.getPassword())));
        
        if (userOpt.isPresent()) {
            User u = userOpt.get();
            u.setPassword(null);
            return ResponseEntity.ok(u);
        } else {
            return ResponseEntity.status(401).body("Error: Invalid email or password");
        }
    }

    @PutMapping("/profile/{id}")
    public ResponseEntity<User> updateProfile(@PathVariable Long id, @RequestBody User profileData) {
        return userRepository.findById(id).map(user -> {
            user.setCaste(profileData.getCaste());
            user.setSchoolName(profileData.getSchoolName());
            user.setAddress(profileData.getAddress());
            user.setCgpa(profileData.getCgpa());
            user.setBankAccountNumber(profileData.getBankAccountNumber());
            user.setIdProofBase64(profileData.getIdProofBase64());
            User saved = userRepository.save(user);
            saved.setPassword(null);
            return ResponseEntity.ok(saved);
        }).orElse(ResponseEntity.notFound().build());
    }
}
