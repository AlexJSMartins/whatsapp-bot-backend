import { Test, TestingModule } from '@nestjs/testing';
import { WhatsappSessionService } from './whatsapp-session.service';

describe('WhatsappSessionService', () => {
  let service: WhatsappSessionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [WhatsappSessionService],
    }).compile();

    service = module.get<WhatsappSessionService>(WhatsappSessionService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
